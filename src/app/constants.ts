/** The top of the view the controls cover, in pixels, which the map is kept clear of when it is fitted to the window. */
export const CONTROLS_INSET = 64;

/** The levels of detail, from the whole map down to one card filling the window. */
/** Above this zoom the labels inside the pictures appear, and the pin button sits fully on the card's title bar. */
export const CLOSE_UP_ZOOM = 1.3;

/** Above this zoom a card's title bar sticks to the window, and the pin of a card that is not pinned starts to fade in on it. */
export const PIN_REVEAL_START_ZOOM = 1;

export const LOD_OVERVIEW = 0;
export const LOD_CARDS = 1;
export const LOD_CLOSE_UP = 2;
export const LOD_DETAIL = 3;
