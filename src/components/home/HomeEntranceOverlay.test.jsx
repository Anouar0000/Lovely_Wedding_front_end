import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import HomeEntranceOverlay from "./HomeEntranceOverlay";

describe("HomeEntranceOverlay", () => {
  const originalMatchMedia = window.matchMedia;
  const originalPlay = HTMLMediaElement.prototype.play;

  const mockViewport = (isDesktop, reducedMotion = false) => {
    window.matchMedia = (query) => ({
      matches:
        query === "(min-width: 1024px)"
          ? isDesktop
          : query === "(prefers-reduced-motion: reduce)"
          ? reducedMotion
          : false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    });
  };

  beforeEach(() => {
    window.sessionStorage.clear();
    jest.useFakeTimers();
    HTMLMediaElement.prototype.play = jest.fn(() => Promise.resolve());
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    HTMLMediaElement.prototype.play = originalPlay;
    window.sessionStorage.clear();
    jest.useRealTimers();
  });

  test("does not render on mobile viewports", () => {
    mockViewport(false);
    render(<HomeEntranceOverlay />);
    expect(screen.queryByRole("button", { name: /passer/i })).not.toBeInTheDocument();
  });

  test("does not render when prefers-reduced-motion is enabled", () => {
    mockViewport(true, true);
    render(<HomeEntranceOverlay />);
    expect(screen.queryByRole("button", { name: /passer/i })).not.toBeInTheDocument();
  });

  test("renders once per session on desktop and fades out when skipped", () => {
    mockViewport(true);
    const { unmount } = render(<HomeEntranceOverlay />);

    const skipButton = screen.getByRole("button", { name: /passer/i });
    expect(skipButton).toBeInTheDocument();
    expect(window.sessionStorage.getItem("lw_home_entrance_seen")).toBe("1");

    userEvent.click(skipButton);
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole("button", { name: /passer/i })).not.toBeInTheDocument();
    unmount();

    // Second render in the same session stays hidden
    render(<HomeEntranceOverlay />);
    expect(screen.queryByRole("button", { name: /passer/i })).not.toBeInTheDocument();
  });
});
