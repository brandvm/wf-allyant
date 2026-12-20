// [data-player] inside a [data-modal]: plays its film from the start with
// sound when the dialog opens, pauses when it closes; play, seek, sound and
// full screen; the controls hide after 2.5 s without movement.
export function initVideoPlayer() {
  document.querySelectorAll<HTMLElement>('[data-player]').forEach((root) => {
    const video = root.querySelector('video');
    const modal = root.closest<HTMLElement>('[data-modal]');
    const get = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-player-${n}]`);
    const play = get<HTMLButtonElement>('play');
    const mute = get<HTMLButtonElement>('mute');
    const track = get<HTMLInputElement>('track');
    if (!video || !modal || !play || !track) return;
    const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const swap = (b: HTMLElement | null, a: string, off: string, on: boolean) => {
      b?.querySelector('i')?.classList.toggle(a, on);
      b?.querySelector('i')?.classList.toggle(off, !on);
    };
    let idle = 0;
    const wake = () => {
      root.removeAttribute('data-player-idle');
      clearTimeout(idle);
      idle = window.setTimeout(() => !video.paused && root.setAttribute('data-player-idle', ''), 2500);
    };
    const state = () => {
      swap(play, 'ph-play', 'ph-pause', video.paused);
      play.setAttribute('aria-label', video.paused ? 'Play' : 'Pause');
      swap(mute, 'ph-speaker-slash', 'ph-speaker-high', video.muted);
      mute?.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute');
      wake();
    };
    const toggle = () => (video.paused ? void video.play().catch(() => {}) : video.pause());
    play.addEventListener('click', toggle);
    video.addEventListener('click', toggle);
    mute?.addEventListener('click', () => (video.muted = !video.muted));
    get('fullscreen')?.addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()));
    track.addEventListener('input', () => (video.currentTime = (Number(track.value) / 100) * (video.duration || 0)));
    video.addEventListener('timeupdate', () => {
      track.value = String((video.currentTime / (video.duration || 1)) * 100);
      track.setAttribute('aria-valuetext', time(video.currentTime));
      const t = get('time');
      if (t) t.textContent = time(video.currentTime);
    });
    video.addEventListener('loadedmetadata', () => { const d = get('duration'); if (d) d.textContent = time(video.duration); });
    ['play', 'pause', 'volumechange'].forEach((e) => video.addEventListener(e, state));
    ['pointermove', 'keydown', 'focusin'].forEach((e) => root.addEventListener(e, wake));
    new MutationObserver(() => {
      const open = modal.classList.contains('is-open');
      if (open && video.paused) { video.currentTime = 0; void video.play().catch(() => {}); }
      else if (!open) video.pause();
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  });
}
