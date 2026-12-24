// On touch screens, focusing a text box opens the keyboard, which covers half the page
export function isTouchScreen(): boolean {
    return window.matchMedia("(pointer: coarse)").matches;
}
