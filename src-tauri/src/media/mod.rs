pub mod gsmtc;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum PlaybackStatus {
    Playing,
    Paused,
    Stopped,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaState {
    pub title: String,
    pub artist: String,
    pub album: String,
    pub source_app: String,
    pub status: PlaybackStatus,
    pub position_secs: f64,
    pub duration_secs: f64,
    pub updated_at_ms: u64,
    pub thumbnail_data_url: Option<String>,
    pub can_play_pause: bool,
    pub can_next: bool,
    pub can_prev: bool,
}

#[derive(Debug, Clone, Copy, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MediaAction {
    PlayPause,
    Next,
    Prev,
}

pub fn normalize_source_app_name(raw_aumid: &str) -> String {
    let lower = raw_aumid.to_lowercase();
    if lower.contains("chrome") {
        "Chrome".to_string()
    } else if lower.contains("msedge") || lower.contains("edge") {
        "Edge".to_string()
    } else if lower.contains("firefox") {
        "Firefox".to_string()
    } else if lower.contains("brave") {
        "Brave".to_string()
    } else if lower.contains("opera") {
        "Opera".to_string()
    } else if lower.contains("vivaldi") {
        "Vivaldi".to_string()
    } else if lower.contains("spotify") {
        "Spotify".to_string()
    } else if lower.contains("applemusic") || lower.contains("itunes") {
        "Apple Music".to_string()
    } else if lower.contains("vlc") {
        "VLC".to_string()
    } else if lower.contains("zunemusic") || lower.contains("mediaplayer") {
        "Media Player".to_string()
    } else {
        let base = raw_aumid
            .rsplit(['\\', '/', '!'])
            .next()
            .unwrap_or(raw_aumid)
            .trim_end_matches(".exe")
            .trim_end_matches(".EXE");
        if base.is_empty() {
            "Media".to_string()
        } else {
            let mut chars = base.chars();
            match chars.next() {
                Some(first) => format!("{}{}", first.to_uppercase(), chars.as_str()),
                None => "Media".to_string(),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_common_browser_and_player_ids() {
        assert_eq!(normalize_source_app_name("chrome.exe"), "Chrome");
        assert_eq!(
            normalize_source_app_name("MSEdge.UserData.Default"),
            "Edge"
        );
        assert_eq!(
            normalize_source_app_name("SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify"),
            "Spotify"
        );
        assert_eq!(normalize_source_app_name("vlc.exe"), "VLC");
        assert_eq!(normalize_source_app_name(""), "Media");
    }
}
