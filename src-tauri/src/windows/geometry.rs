use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct MonitorRect {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub scale_factor: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct WorkAreaRect {
    pub left: i32,
    pub top: i32,
    pub right: i32,
    pub bottom: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InteractiveRect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

impl Default for InteractiveRect {
    fn default() -> Self {
        Self {
            x: 162.0,
            y: 0.0,
            width: 136.0,
            height: 24.0,
        }
    }
}

/// Computes the physical top-left (x, y) position of the `notch` canvas window
/// centered horizontally at the top edge of `monitor`, adjusted for DPI scaling and user offsets.
pub fn compute_notch_window_pos(
    monitor: MonitorRect,
    canvas_logical_w: f64,
    offset_x_logical: i32,
    offset_y_logical: i32,
) -> (i32, i32) {
    let scale = if monitor.scale_factor.is_finite() && monitor.scale_factor > 0.0 {
        monitor.scale_factor
    } else {
        1.0
    };
    let canvas_phys_w = (canvas_logical_w * scale).round() as i32;
    let offset_x_phys = (f64::from(offset_x_logical) * scale).round() as i32;
    let offset_y_phys = (f64::from(offset_y_logical.max(0)) * scale).round() as i32;

    let centered_x = monitor.x + (monitor.width as i32 - canvas_phys_w) / 2 + offset_x_phys;

    // Keep at least half of the canvas inside monitor bounds so the notch cannot vanish off-screen.
    let min_x = monitor.x - canvas_phys_w / 4;
    let max_x = monitor.x + monitor.width as i32 - (canvas_phys_w * 3) / 4;
    let clamped_x = if min_x <= max_x {
        centered_x.clamp(min_x, max_x)
    } else {
        monitor.x + (monitor.width as i32 - canvas_phys_w) / 2
    };

    let max_y = monitor.y + ((monitor.height as i32) / 6).max(0);
    let clamped_y = (monitor.y + offset_y_phys).clamp(monitor.y, max_y);

    (clamped_x, clamped_y)
}

/// Computes the physical top-left (x, y) position of the `flyout` telemetry popup card
/// anchored to the bottom-right corner of the monitor's usable work area (above the taskbar).
pub fn compute_flyout_window_pos(
    work_area: WorkAreaRect,
    flyout_phys_w: i32,
    flyout_phys_h: i32,
    margin_phys: i32,
) -> (i32, i32) {
    let desired_x = work_area.right - flyout_phys_w - margin_phys;
    let desired_y = work_area.bottom - flyout_phys_h - margin_phys;

    let max_x = (work_area.right - flyout_phys_w).max(work_area.left);
    let max_y = (work_area.bottom - flyout_phys_h).max(work_area.top);

    let x = desired_x.clamp(work_area.left, max_x);
    let y = desired_y.clamp(work_area.top, max_y);
    (x, y)
}

/// Tests whether a screen-space physical cursor coordinate falls inside the logical
/// interactive notch region (plus a symmetric hysteresis padding in logical pixels).
pub fn is_cursor_inside_notch(
    cursor_phys_x: i32,
    cursor_phys_y: i32,
    win_phys_x: i32,
    win_phys_y: i32,
    scale_factor: f64,
    rect_logical: &InteractiveRect,
    hysteresis_logical: f64,
) -> bool {
    let scale = if scale_factor.is_finite() && scale_factor > 0.0 {
        scale_factor
    } else {
        1.0
    };
    let local_x = f64::from(cursor_phys_x - win_phys_x) / scale;
    let local_y = f64::from(cursor_phys_y - win_phys_y) / scale;

    let pad = hysteresis_logical.max(0.0);
    let min_x = rect_logical.x - pad;
    let max_x = rect_logical.x + rect_logical.width + pad;
    let min_y = (rect_logical.y - pad).max(0.0);
    let max_y = rect_logical.y + rect_logical.height + pad;

    local_x >= min_x && local_x <= max_x && local_y >= min_y && local_y <= max_y
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn notch_centers_accurately_across_dpi_scales() {
        // 1920x1080 at 100%
        let m100 = MonitorRect {
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
            scale_factor: 1.0,
        };
        assert_eq!(compute_notch_window_pos(m100, 460.0, 0, 0), (730, 0));

        // 1920x1080 at 125% (canvas phys = 575)
        let m125 = MonitorRect {
            x: 0,
            y: 0,
            width: 1920,
            height: 1080,
            scale_factor: 1.25,
        };
        assert_eq!(compute_notch_window_pos(m125, 460.0, 0, 0), (672, 0));

        // 2560x1440 at 150% (canvas phys = 690) with +20 logical X and +4 logical Y offset
        let m150 = MonitorRect {
            x: 0,
            y: 0,
            width: 2560,
            height: 1440,
            scale_factor: 1.5,
        };
        assert_eq!(compute_notch_window_pos(m150, 460.0, 20, 4), (965, 6));
    }

    #[test]
    fn notch_supports_negative_secondary_monitor_origin() {
        let left_monitor = MonitorRect {
            x: -1920,
            y: 0,
            width: 1920,
            height: 1080,
            scale_factor: 1.0,
        };
        assert_eq!(
            compute_notch_window_pos(left_monitor, 460.0, 0, 0),
            (-1190, 0)
        );
    }

    #[test]
    fn flyout_anchors_above_taskbar_and_clamps_on_small_screen() {
        let work_area = WorkAreaRect {
            left: 0,
            top: 0,
            right: 1920,
            bottom: 1032,
        };
        assert_eq!(
            compute_flyout_window_pos(work_area, 356, 360, 12),
            (1552, 660)
        );

        let tiny = WorkAreaRect {
            left: 0,
            top: 0,
            right: 320,
            bottom: 300,
        };
        assert_eq!(compute_flyout_window_pos(tiny, 356, 360, 12), (0, 0));
    }

    #[test]
    fn cursor_hit_test_respects_scale_and_hysteresis() {
        let rect = InteractiveRect {
            x: 162.0,
            y: 0.0,
            width: 136.0,
            height: 24.0,
        };
        // Window at x=672, y=0, scale=1.25. Logical x=200 => phys x = 672 + 250 = 922
        assert!(is_cursor_inside_notch(922, 10, 672, 0, 1.25, &rect, 4.0));
        // Outside by 3 logical px -> inside when hysteresis=6.0, outside when hysteresis=0.0
        let edge_phys_y = (27.0_f64 * 1.25).round() as i32;
        assert!(is_cursor_inside_notch(
            922,
            edge_phys_y,
            672,
            0,
            1.25,
            &rect,
            6.0
        ));
        assert!(!is_cursor_inside_notch(
            922,
            edge_phys_y,
            672,
            0,
            1.25,
            &rect,
            0.0
        ));
    }
}
