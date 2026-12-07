import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TicketStub from "@/components/TicketStub";

const router = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const props = {
  href: "/nl/shop",
  label: "Koop het boek",
  bonVoyage: "Goede reis!",
  opening: "Op naar de boekenwinkel…",
};

const stub = () => document.querySelector(".pass-stub")!;
const overlay = () => document.querySelector(".voyage");
const link = () => screen.getByRole("link", { name: /Koop het boek/ });

describe("TicketStub", () => {
  let open: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    router.push.mockClear();
    open = vi.fn();
    vi.stubGlobal("open", open);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("is a normal link to the books page of this site (works without JavaScript too)", () => {
    render(<TicketStub {...props} />);
    expect(link()).toHaveAttribute("href", "/nl/shop");
    expect(link()).not.toHaveAttribute("target");
    expect(overlay()).toBeNull();
  });

  it("tears off, shows the bon-voyage screen, then goes to the books page", () => {
    render(<TicketStub {...props} />);
    const notPrevented = fireEvent.click(link());
    expect(notPrevented).toBe(false); // we take over the navigation

    expect(stub()).toHaveClass("is-wiggle");
    act(() => vi.advanceTimersByTime(200));
    expect(stub()).toHaveClass("is-torn");

    act(() => vi.advanceTimersByTime(250)); // 450 ms
    expect(overlay()).toHaveClass("is-shown");
    expect(screen.getByText("Goede reis!")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Op naar de boekenwinkel…");
    expect(router.push).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(500)); // 950 ms
    expect(router.push).toHaveBeenCalledOnce();
    expect(router.push).toHaveBeenCalledWith("/nl/shop");
    expect(open).not.toHaveBeenCalled(); // never Amazon from here
  });

  it("ignores extra clicks while the animation runs", () => {
    render(<TicketStub {...props} />);
    fireEvent.click(link());
    expect(fireEvent.click(link())).toBe(false);
    act(() => vi.advanceTimersByTime(2500));
    expect(router.push).toHaveBeenCalledOnce();
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }])(
    "leaves %o clicks to the browser",
    (init) => {
      render(<TicketStub {...props} />);
      fireEvent.click(link(), init);
      expect(stub()).not.toHaveClass("is-wiggle");
      act(() => vi.advanceTimersByTime(2500));
      expect(router.push).not.toHaveBeenCalled();
    },
  );

  it("skips the animation for people who prefer reduced motion", () => {
    (globalThis as { __reducedMotion?: boolean }).__reducedMotion = true;
    render(<TicketStub {...props} />);
    fireEvent.click(link());
    expect(overlay()).toBeNull();
    expect(router.push).not.toHaveBeenCalled(); // the plain link navigates instead
  });

  it("cleans up its timers when it disappears mid-animation", () => {
    const { unmount } = render(<TicketStub {...props} />);
    fireEvent.click(link());
    unmount();
    act(() => vi.advanceTimersByTime(2500));
    expect(router.push).not.toHaveBeenCalled();
  });
});
