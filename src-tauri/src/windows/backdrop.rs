#[cfg(target_os = "windows")]
use tauri::WebviewWindow;

/// Marks a window with `WDA_EXCLUDEFROMCAPTURE` when Liquid Glass is active so live desktop
/// backdrop capture captures everything *behind* Kova without capturing Kova itself.
#[cfg(target_os = "windows")]
pub fn set_exclude_from_capture(window: &WebviewWindow, exclude: bool) {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::UI::WindowsAndMessaging::{
        SetWindowDisplayAffinity, WINDOW_DISPLAY_AFFINITY, WDA_EXCLUDEFROMCAPTURE, WDA_NONE,
    };

    if let Ok(hwnd_raw) = window.hwnd() {
        let hwnd = HWND(hwnd_raw.0);
        let affinity: WINDOW_DISPLAY_AFFINITY = if exclude {
            WDA_EXCLUDEFROMCAPTURE
        } else {
            WDA_NONE
        };
        unsafe {
            let _ = SetWindowDisplayAffinity(hwnd, affinity);
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn set_exclude_from_capture(_window: &tauri::WebviewWindow, _exclude: bool) {}

/// Captures a small physical-pixel desktop region `(x, y, src_w, src_h)` using Win32 GDI BitBlt,
/// downsampled cleanly by `downsample` (e.g. 2x) into raw RGBA bytes prefixed with an 8-byte
/// little-endian `[u32 width, u32 height]` header for zero-decode WebGL `texImage2D` upload.
#[cfg(target_os = "windows")]
pub fn capture_desktop_region_rgba(
    x: i32,
    y: i32,
    src_w: i32,
    src_h: i32,
    downsample: i32,
) -> Option<Vec<u8>> {
    use std::ffi::c_void;
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Gdi::{
        CreateCompatibleDC, CreateDIBSection, DeleteDC, DeleteObject, GetDC, ReleaseDC,
        SelectObject, SetStretchBltMode, StretchBlt, BITMAPINFO, BITMAPINFOHEADER, BI_RGB,
        DIB_RGB_COLORS, HALFTONE, SRCCOPY,
    };

    if src_w <= 0 || src_h <= 0 {
        return None;
    }

    let factor = downsample.clamp(1, 4);
    let dst_w = (src_w / factor).clamp(16, 640);
    let dst_h = (src_h / factor).clamp(16, 640);

    unsafe {
        let screen_dc = GetDC(Some(HWND::default()));
        if screen_dc.is_invalid() {
            return None;
        }

        let mem_dc = CreateCompatibleDC(Some(screen_dc));
        if mem_dc.is_invalid() {
            let _ = ReleaseDC(Some(HWND::default()), screen_dc);
            return None;
        }

        let bmi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: dst_w,
                // Negative height = top-down DIB matching WebGL texture row order
                biHeight: -dst_h,
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };

        let mut bits_ptr: *mut c_void = std::ptr::null_mut();
        let Ok(hbitmap) =
            CreateDIBSection(Some(mem_dc), &bmi, DIB_RGB_COLORS, &mut bits_ptr, None, 0)
        else {
            let _ = DeleteDC(mem_dc);
            let _ = ReleaseDC(Some(HWND::default()), screen_dc);
            return None;
        };

        if hbitmap.is_invalid() || bits_ptr.is_null() {
            let _ = DeleteDC(mem_dc);
            let _ = ReleaseDC(Some(HWND::default()), screen_dc);
            return None;
        }

        let old_obj = SelectObject(mem_dc, hbitmap.into());
        let _ = SetStretchBltMode(mem_dc, HALFTONE);
        let blt_ok = StretchBlt(
            mem_dc,
            0,
            0,
            dst_w,
            dst_h,
            Some(screen_dc),
            x,
            y,
            src_w,
            src_h,
            SRCCOPY,
        )
        .as_bool();

        let result = if blt_ok {
            let pixel_count = (dst_w as usize) * (dst_h as usize);
            let byte_len = pixel_count * 4;
            let src_slice = std::slice::from_raw_parts(bits_ptr as *const u8, byte_len);

            let mut out = Vec::with_capacity(8 + byte_len);
            out.extend_from_slice(&(dst_w as u32).to_le_bytes());
            out.extend_from_slice(&(dst_h as u32).to_le_bytes());

            // Convert BGRA (Windows DIB) -> RGBA (WebGL) with opaque alpha
            for chunk in src_slice.as_chunks::<4>().0 {
                out.push(chunk[2]); // R
                out.push(chunk[1]); // G
                out.push(chunk[0]); // B
                out.push(255); // A
            }
            Some(out)
        } else {
            None
        };

        let _ = SelectObject(mem_dc, old_obj);
        let _ = DeleteObject(hbitmap.into());
        let _ = DeleteDC(mem_dc);
        let _ = ReleaseDC(Some(HWND::default()), screen_dc);

        result
    }
}

#[cfg(not(target_os = "windows"))]
pub fn capture_desktop_region_rgba(
    _x: i32,
    _y: i32,
    _src_w: i32,
    _src_h: i32,
    _downsample: i32,
) -> Option<Vec<u8>> {
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_zero_or_negative_capture_dimensions() {
        assert!(capture_desktop_region_rgba(0, 0, 0, 100, 2).is_none());
        assert!(capture_desktop_region_rgba(0, 0, -20, 100, 2).is_none());
    }

    #[test]
    #[ignore = "Requires active Windows desktop session"]
    fn captures_real_desktop_crop_as_rgba() {
        let data = capture_desktop_region_rgba(0, 0, 320, 160, 2).expect("capture succeeds");
        assert!(data.len() > 8);
        let w = u32::from_le_bytes(data[0..4].try_into().unwrap());
        let h = u32::from_le_bytes(data[4..8].try_into().unwrap());
        assert_eq!(w, 160);
        assert_eq!(h, 80);
        assert_eq!(data.len(), 8 + (w as usize * h as usize * 4));
    }
}
