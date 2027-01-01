#[cfg(target_os = "windows")]
mod win_pdh {
    use windows::core::w;
    use windows::Win32::System::Performance::{
        PdhAddEnglishCounterW, PdhCloseQuery, PdhCollectQueryData, PdhGetFormattedCounterArrayW,
        PdhOpenQueryW, PDH_FMT_COUNTERVALUE_ITEM_W, PDH_FMT_DOUBLE, PDH_HCOUNTER, PDH_HQUERY,
    };

    const ERROR_SUCCESS: u32 = 0;
    const PDH_MORE_DATA: u32 = 0x8000_07D2;

    pub struct GpuPdhCollector {
        query: PDH_HQUERY,
        counter: PDH_HCOUNTER,
        initialized: bool,
    }

    // PDH handles are exclusively used inside our single telemetry worker task.
    unsafe impl Send for GpuPdhCollector {}

    impl GpuPdhCollector {
        pub fn new() -> Self {
            let mut query = PDH_HQUERY::default();
            let mut counter = PDH_HCOUNTER::default();
            let ok = unsafe {
                if PdhOpenQueryW(None, 0, &mut query) != ERROR_SUCCESS {
                    false
                } else {
                    let status = PdhAddEnglishCounterW(
                        query,
                        w!(r"\GPU Engine(*engtype_3D)\Utilization Percentage"),
                        0,
                        &mut counter,
                    );
                    if status == ERROR_SUCCESS {
                        let _ = PdhCollectQueryData(query);
                        true
                    } else {
                        let _ = PdhCloseQuery(query);
                        false
                    }
                }
            };

            Self {
                query,
                counter,
                initialized: ok,
            }
        }

        pub fn sample_usage(&mut self) -> Option<f32> {
            if !self.initialized {
                return None;
            }
            unsafe {
                if PdhCollectQueryData(self.query) != ERROR_SUCCESS {
                    return None;
                }

                let mut buf_size: u32 = 0;
                let mut item_count: u32 = 0;
                let first = PdhGetFormattedCounterArrayW(
                    self.counter,
                    PDH_FMT_DOUBLE,
                    &mut buf_size,
                    &mut item_count,
                    None,
                );
                if first != PDH_MORE_DATA || buf_size == 0 || item_count == 0 {
                    return Some(0.0);
                }

                let mut raw = vec![0u8; buf_size as usize];
                let ptr = raw.as_mut_ptr() as *mut PDH_FMT_COUNTERVALUE_ITEM_W;
                let second = PdhGetFormattedCounterArrayW(
                    self.counter,
                    PDH_FMT_DOUBLE,
                    &mut buf_size,
                    &mut item_count,
                    Some(ptr),
                );
                if second != ERROR_SUCCESS {
                    return None;
                }

                let slice = std::slice::from_raw_parts(ptr, item_count as usize);
                let mut total: f64 = 0.0;
                for item in slice {
                    if item.FmtValue.CStatus == 0 {
                        let v = item.FmtValue.Anonymous.doubleValue;
                        if v.is_finite() && v > 0.0 {
                            total += v;
                        }
                    }
                }
                Some((total as f32).clamp(0.0, 100.0))
            }
        }
    }

    impl Drop for GpuPdhCollector {
        fn drop(&mut self) {
            if self.initialized {
                unsafe {
                    let _ = PdhCloseQuery(self.query);
                }
            }
        }
    }

    impl Default for GpuPdhCollector {
        fn default() -> Self {
            Self::new()
        }
    }
}

#[cfg(target_os = "windows")]
pub use win_pdh::GpuPdhCollector;

#[cfg(not(target_os = "windows"))]
pub struct GpuPdhCollector;

#[cfg(not(target_os = "windows"))]
impl GpuPdhCollector {
    pub fn new() -> Self {
        Self
    }
    pub fn sample_usage(&mut self) -> Option<f32> {
        None
    }
}
