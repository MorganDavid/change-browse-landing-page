// A strip of the frame's colour beside the page. Blank parts move the window.
import { View } from "gpui-kit";
import { renderWindowDragArea } from "core/component-library";
import { getTheme } from "core/theme";
import { div } from "gpui-kit";

export default class ArcFrame extends View {
  render() {
    return div().relative().size_full().bg(getTheme().surface)
      .child(renderWindowDragArea().absolute().top(0).left(0).size_full());
  }
}
