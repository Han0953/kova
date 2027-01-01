pub struct ThermalSample {
    pub cpu_celsius: Option<f32>,
    pub gpu_celsius: Option<f32>,
    pub gpu_name: String,
    pub cpu_source: String,
    pub gpu_source: String,
}

#[cfg(target_os = "windows")]
mod win_thermal {
    use super::ThermalSample;
    use libloading::Library;
    use serde::Deserialize;
    use std::ffi::{c_char, c_int, c_uint, c_void, CStr};
    use wmi::{COMLibrary, WMIConnection};

    #[derive(Debug, Deserialize)]
    #[serde(rename_all = "PascalCase")]
    struct VideoControllerRow {
        name: Option<String>,
    }

    #[derive(Debug, Deserialize)]
    #[serde(rename_all = "PascalCase")]
    struct LhmSensorRow {
        name: Option<String>,
        value: Option<f32>,
    }

    #[derive(Debug, Deserialize)]
    #[serde(rename_all = "PascalCase")]
    struct AcpiThermalRow {
        current_temperature: Option<u32>,
    }

    // ---- AMD ADL (atiadlxx.dll) minimal FFI definitions ----
    const ADL_OK: c_int = 0;
    const ADL_MAX_PATH: usize = 256;

    #[repr(C)]
    struct AdlAdapterInfo {
        i_size: c_int,
        i_adapter_index: c_int,
        str_udid: [c_char; ADL_MAX_PATH],
        i_bus_number: c_int,
        i_device_number: c_int,
        i_function_number: c_int,
        i_vendor_id: c_int,
        str_adapter_name: [c_char; ADL_MAX_PATH],
        str_display_name: [c_char; ADL_MAX_PATH],
        i_present: c_int,
        i_exist: c_int,
        str_driver_path: [c_char; ADL_MAX_PATH],
        str_driver_path_ext: [c_char; ADL_MAX_PATH],
        str_pnp_string: [c_char; ADL_MAX_PATH],
        i_os_display_index: c_int,
    }

    #[repr(C)]
    struct AdlTemperature {
        i_size: c_int,
        i_temperature: c_int, // millidegrees Celsius
    }

    type AdlMalloc = extern "C" fn(c_int) -> *mut c_void;
    type Adl2MainControlCreate =
        unsafe extern "C" fn(AdlMalloc, c_int, *mut *mut c_void) -> c_int;
    type Adl2MainControlDestroy = unsafe extern "C" fn(*mut c_void) -> c_int;
    type Adl2AdapterNumberOfAdaptersGet = unsafe extern "C" fn(*mut c_void, *mut c_int) -> c_int;
    type Adl2AdapterAdapterInfoGet =
        unsafe extern "C" fn(*mut c_void, *mut AdlAdapterInfo, c_int) -> c_int;
    type Adl2OverdriveNTempGet =
        unsafe extern "C" fn(*mut c_void, c_int, c_int, *mut c_int) -> c_int;
    type Adl2Overdrive5TempGet =
        unsafe extern "C" fn(*mut c_void, c_int, c_int, *mut AdlTemperature) -> c_int;

    extern "C" fn adl_malloc(size: c_int) -> *mut c_void {
        if size <= 0 {
            return std::ptr::null_mut();
        }
        let layout = match std::alloc::Layout::from_size_align(size as usize, 8) {
            Ok(l) => l,
            Err(_) => return std::ptr::null_mut(),
        };
        unsafe { std::alloc::alloc_zeroed(layout) as *mut c_void }
    }

    struct AmdAdlProvider {
        _lib: Library,
        ctx: *mut c_void,
        adapter_index: c_int,
        destroy_fn: Adl2MainControlDestroy,
        odn_temp_fn: Option<Adl2OverdriveNTempGet>,
        od5_temp_fn: Option<Adl2Overdrive5TempGet>,
        gpu_name: Option<String>,
    }

    unsafe impl Send for AmdAdlProvider {}

    impl AmdAdlProvider {
        fn try_init() -> Option<Self> {
            unsafe {
                let lib = Library::new("atiadlxx.dll").ok()?;
                let create_fn = *lib
                    .get::<Adl2MainControlCreate>(b"ADL2_Main_Control_Create\0")
                    .ok()?;
                let destroy_fn = *lib
                    .get::<Adl2MainControlDestroy>(b"ADL2_Main_Control_Destroy\0")
                    .ok()?;
                let num_fn = *lib
                    .get::<Adl2AdapterNumberOfAdaptersGet>(b"ADL2_Adapter_NumberOfAdapters_Get\0")
                    .ok()?;
                let info_fn = *lib
                    .get::<Adl2AdapterAdapterInfoGet>(b"ADL2_Adapter_AdapterInfo_Get\0")
                    .ok()?;

                let mut ctx: *mut c_void = std::ptr::null_mut();
                if create_fn(adl_malloc, 1, &mut ctx) != ADL_OK || ctx.is_null() {
                    return None;
                }

                let mut num_adapters: c_int = 0;
                if num_fn(ctx, &mut num_adapters) != ADL_OK || num_adapters <= 0 {
                    let _ = destroy_fn(ctx);
                    return None;
                }

                let mut infos: Vec<AdlAdapterInfo> =
                    (0..num_adapters as usize).map(|_| std::mem::zeroed()).collect();
                let byte_len = (infos.len() * std::mem::size_of::<AdlAdapterInfo>()) as c_int;
                let mut adapter_index: c_int = 0;
                let mut gpu_name: Option<String> = None;

                if info_fn(ctx, infos.as_mut_ptr(), byte_len) == ADL_OK {
                    if let Some(active) = infos
                        .iter()
                        .find(|a| a.i_present != 0 && a.i_vendor_id == 1002)
                        .or_else(|| infos.first())
                    {
                        adapter_index = active.i_adapter_index;
                        let name = CStr::from_ptr(active.str_adapter_name.as_ptr())
                            .to_string_lossy()
                            .trim()
                            .to_string();
                        if !name.is_empty() {
                            gpu_name = Some(name);
                        }
                    }
                }

                let odn_temp_fn = lib
                    .get::<Adl2OverdriveNTempGet>(b"ADL2_OverdriveN_Temperature_Get\0")
                    .ok()
                    .map(|f| *f);
                let od5_temp_fn = lib
                    .get::<Adl2Overdrive5TempGet>(b"ADL2_Overdrive5_Temperature_Get\0")
                    .ok()
                    .map(|f| *f);

                if odn_temp_fn.is_none() && od5_temp_fn.is_none() {
                    let _ = destroy_fn(ctx);
                    return None;
                }

                Some(Self {
                    _lib: lib,
                    ctx,
                    adapter_index,
                    destroy_fn,
                    odn_temp_fn,
                    od5_temp_fn,
                    gpu_name,
                })
            }
        }

        fn read_temp(&self) -> Option<f32> {
            unsafe {
                if let Some(odn) = self.odn_temp_fn {
                    let mut raw: c_int = 0;
                    // Temperature type 1 = Edge temperature (millidegrees C or direct C depending on driver)
                    if odn(self.ctx, self.adapter_index, 1, &mut raw) == ADL_OK && raw > 0 {
                        let c = if raw > 1000 {
                            (raw as f32) / 1000.0
                        } else {
                            raw as f32
                        };
                        if (10.0..=125.0).contains(&c) {
                            return Some(c);
                        }
                    }
                }
                if let Some(od5) = self.od5_temp_fn {
                    let mut t = AdlTemperature {
                        i_size: std::mem::size_of::<AdlTemperature>() as c_int,
                        i_temperature: 0,
                    };
                    if od5(self.ctx, self.adapter_index, 0, &mut t) == ADL_OK && t.i_temperature > 0
                    {
                        let c = (t.i_temperature as f32) / 1000.0;
                        if (10.0..=125.0).contains(&c) {
                            return Some(c);
                        }
                    }
                }
            }
            None
        }
    }

    impl Drop for AmdAdlProvider {
        fn drop(&mut self) {
            unsafe {
                let _ = (self.destroy_fn)(self.ctx);
            }
        }
    }

    // ---- NVIDIA NVML (nvml.dll) minimal FFI definitions ----
    type NvmlInitV2 = unsafe extern "C" fn() -> c_uint;
    type NvmlShutdown = unsafe extern "C" fn() -> c_uint;
    type NvmlDeviceGetHandleByIndexV2 = unsafe extern "C" fn(c_uint, *mut *mut c_void) -> c_uint;
    type NvmlDeviceGetTemperature =
        unsafe extern "C" fn(*mut c_void, c_uint, *mut c_uint) -> c_uint;

    struct NvidiaNvmlProvider {
        _lib: Library,
        device: *mut c_void,
        shutdown_fn: NvmlShutdown,
        temp_fn: NvmlDeviceGetTemperature,
    }

    unsafe impl Send for NvidiaNvmlProvider {}

    impl NvidiaNvmlProvider {
        fn try_init() -> Option<Self> {
            unsafe {
                let lib = Library::new("nvml.dll").ok()?;
                let init_fn = *lib.get::<NvmlInitV2>(b"nvmlInit_v2\0").ok()?;
                let shutdown_fn = *lib.get::<NvmlShutdown>(b"nvmlShutdown\0").ok()?;
                let handle_fn = *lib
                    .get::<NvmlDeviceGetHandleByIndexV2>(b"nvmlDeviceGetHandleByIndex_v2\0")
                    .ok()?;
                let temp_fn = *lib
                    .get::<NvmlDeviceGetTemperature>(b"nvmlDeviceGetTemperature\0")
                    .ok()?;

                if init_fn() != 0 {
                    return None;
                }
                let mut device: *mut c_void = std::ptr::null_mut();
                if handle_fn(0, &mut device) != 0 || device.is_null() {
                    let _ = shutdown_fn();
                    return None;
                }

                Some(Self {
                    _lib: lib,
                    device,
                    shutdown_fn,
                    temp_fn,
                })
            }
        }

        fn read_temp(&self) -> Option<f32> {
            unsafe {
                let mut temp: c_uint = 0;
                if (self.temp_fn)(self.device, 0, &mut temp) == 0 && (10..=125).contains(&temp) {
                    Some(temp as f32)
                } else {
                    None
                }
            }
        }
    }

    impl Drop for NvidiaNvmlProvider {
        fn drop(&mut self) {
            unsafe {
                let _ = (self.shutdown_fn)();
            }
        }
    }

    pub struct ThermalCollector {
        amd: Option<AmdAdlProvider>,
        nvidia: Option<NvidiaNvmlProvider>,
        lhm_wmi: Option<WMIConnection>,
        acpi_wmi: Option<WMIConnection>,
        gpu_name: String,
    }

    impl ThermalCollector {
        pub fn new() -> Self {
            let amd = AmdAdlProvider::try_init();
            let nvidia = if amd.is_none() {
                NvidiaNvmlProvider::try_init()
            } else {
                None
            };

            let com = COMLibrary::without_security()
                .or_else(|_| COMLibrary::new())
                .ok();

            let mut gpu_name = amd
                .as_ref()
                .and_then(|a| a.gpu_name.clone())
                .unwrap_or_else(|| "GPU".to_string());

            if gpu_name == "GPU" {
                if let Some(ref c) = com {
                    if let Ok(cimv2) = WMIConnection::new(*c) {
                        if let Ok(rows) =
                            cimv2.raw_query::<VideoControllerRow>("SELECT Name FROM Win32_VideoController")
                        {
                            if let Some(best) = rows
                                .into_iter()
                                .filter_map(|r| r.name)
                                .find(|n| !n.to_lowercase().contains("virtual"))
                            {
                                gpu_name = best.trim().to_string();
                            }
                        }
                    }
                }
            }

            let lhm_wmi = com.as_ref().and_then(|c| {
                WMIConnection::with_namespace_path(r"root\LibreHardwareMonitor", *c).ok()
            });
            let acpi_wmi = com
                .as_ref()
                .and_then(|c| WMIConnection::with_namespace_path(r"root\WMI", *c).ok());

            Self {
                amd,
                nvidia,
                lhm_wmi,
                acpi_wmi,
                gpu_name,
            }
        }

        fn read_lhm_temp(&self, gpu: bool) -> Option<f32> {
            let conn = self.lhm_wmi.as_ref()?;
            let rows = conn
                .raw_query::<LhmSensorRow>(
                    "SELECT Name, Value FROM Sensor WHERE SensorType = 'Temperature'",
                )
                .ok()?;
            for row in rows {
                let name = row.name.unwrap_or_default().to_lowercase();
                let val = row.value?;
                if !(10.0..=125.0).contains(&val) {
                    continue;
                }
                if gpu && (name.contains("gpu") || name.contains("radeon") || name.contains("hot spot")) {
                    return Some(val);
                }
                if !gpu && (name.contains("cpu") || name.contains("tctl") || name.contains("package") || name.contains("core")) {
                    return Some(val);
                }
            }
            None
        }

        fn read_acpi_temp(&self) -> Option<f32> {
            let conn = self.acpi_wmi.as_ref()?;
            let rows = conn
                .raw_query::<AcpiThermalRow>(
                    "SELECT CurrentTemperature FROM MSAcpi_ThermalZoneTemperature",
                )
                .ok()?;
            for row in rows {
                if let Some(decikelvin) = row.current_temperature {
                    let c = ((decikelvin as f32) / 10.0) - 273.15;
                    if (15.0..=120.0).contains(&c) {
                        return Some(c);
                    }
                }
            }
            None
        }

        pub fn sample(&mut self) -> ThermalSample {
            let mut gpu_celsius = None;
            let mut gpu_source = "Fallback (tidak diekspos driver)".to_string();

            if let Some(ref amd) = self.amd {
                if let Some(c) = amd.read_temp() {
                    gpu_celsius = Some(c);
                    gpu_source = "AMD ADL Native (atiadlxx.dll)".to_string();
                }
            }
            if gpu_celsius.is_none() {
                if let Some(ref nv) = self.nvidia {
                    if let Some(c) = nv.read_temp() {
                        gpu_celsius = Some(c);
                        gpu_source = "NVIDIA NVML Native (nvml.dll)".to_string();
                    }
                }
            }
            if gpu_celsius.is_none() {
                if let Some(c) = self.read_lhm_temp(true) {
                    gpu_celsius = Some(c);
                    gpu_source = "LibreHardwareMonitor WMI".to_string();
                }
            }

            let mut cpu_celsius = None;
            let mut cpu_source = "Not exposed without Admin / LHM".to_string();

            if let Some(c) = self.read_lhm_temp(false) {
                cpu_celsius = Some(c);
                cpu_source = "LibreHardwareMonitor WMI".to_string();
            } else if let Some(c) = self.read_acpi_temp() {
                cpu_celsius = Some(c);
                cpu_source = "Windows ACPI ThermalZone".to_string();
            } else if self.amd.is_some() {
                // Option A: On monolithic AMD Ryzen APUs, CPU & Radeon iGPU share the same silicon die.
                if let Some(c) = gpu_celsius {
                    cpu_celsius = Some(c);
                    cpu_source = "AMD APU Die (atiadlxx.dll)".to_string();
                }
            }

            ThermalSample {
                cpu_celsius,
                gpu_celsius,
                gpu_name: self.gpu_name.clone(),
                cpu_source,
                gpu_source,
            }
        }
    }

    impl Default for ThermalCollector {
        fn default() -> Self {
            Self::new()
        }
    }
}

#[cfg(target_os = "windows")]
pub use win_thermal::ThermalCollector;

#[cfg(not(target_os = "windows"))]
pub struct ThermalCollector;

#[cfg(not(target_os = "windows"))]
impl ThermalCollector {
    pub fn new() -> Self {
        Self
    }
    pub fn sample(&mut self) -> ThermalSample {
        ThermalSample {
            cpu_celsius: None,
            gpu_celsius: None,
            gpu_name: "GPU".to_string(),
            cpu_source: "Tidak didukung".to_string(),
            gpu_source: "Tidak didukung".to_string(),
        }
    }
}
