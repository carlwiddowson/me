import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

/**
 * Keeps the viewport where it is when filtering shortens the results.
 * Only as much height as the current scroll position needs is reserved,
 * so no extra gap appears when the page is already scrolled to the top.
 */
export function useStableFilterResults(stateKey: string) {
  const ref = useRef<HTMLDivElement>(null);
  const savedScroll = useRef<number | null>(null);

  const rememberScroll = useCallback(() => {
    savedScroll.current = window.scrollY;
  }, []);

  const stabilize = useCallback((desired: number) => {
    const el = ref.current;
    if (!el) return;
    const child = el.firstElementChild as HTMLElement | null;
    if (!child) return;

    const main = el.closest("main");
    const footer = document.querySelector<HTMLElement>(".site-footer");
    const top = el.getBoundingClientRect().top + window.scrollY;
    const below =
      (main ? parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0) +
      (footer ? footer.getBoundingClientRect().height : 0);

    const childStyle = getComputedStyle(child);
    const natural =
      child.getBoundingClientRect().height +
      (parseFloat(childStyle.marginTop) || 0) +
      (parseFloat(childStyle.marginBottom) || 0);

    const required = desired + document.documentElement.clientHeight - top - below;
    if (desired > 0 && required > natural) {
      el.style.minHeight = Math.ceil(required) + "px";
    } else {
      el.style.minHeight = "";
    }
    if (Math.abs(window.scrollY - desired) > 0.5) {
      window.scrollTo({ top: desired, behavior: "instant" });
    }
  }, []);

  const previous = useRef(stateKey);
  useLayoutEffect(() => {
    if (previous.current === stateKey) return;
    previous.current = stateKey;
    const desired = savedScroll.current ?? window.scrollY;
    savedScroll.current = null;
    stabilize(desired);
  }, [stateKey, stabilize]);

  useEffect(() => {
    // Any earlier reserve was sized for the previous viewport width.
    const onResize = () => {
      const el = ref.current;
      if (el && el.style.minHeight) {
        const desired = window.scrollY;
        stabilize(desired);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [stabilize]);

  return { ref, rememberScroll };
}
