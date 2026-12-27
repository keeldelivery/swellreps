// A synchronous view callback keeps commands and persistence independent of UI assembly.
let renderView = () => {};
function registerRenderer(renderer) { renderView = renderer; }
function requestRender() { return renderView(); }
export { registerRenderer, requestRender };
