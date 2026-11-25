'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { installBrowserHistoryGuard } from './browser-history-guard';

type NavigationAction = () => void;

const BEFORE_UNLOAD_EVENT = 'beforeunload';

export function useNavigationGuardController() {
  const blockers = useRef(new Map<symbol, string | undefined>());
  const pendingAction = useRef<NavigationAction | null>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [description, setDescription] = useState<string>();

  const isBlocked = useCallback(() => blockers.current.size > 0, []);

  const handleBeforeUnload = useCallback(
    (event: BeforeUnloadEvent) => {
      if (!isBlocked()) return;

      event.preventDefault();

      // Support browsers that still require returnValue.
      event.returnValue = true;
    },
    [isBlocked],
  );

  const registerBlocker = useCallback((description?: string) => {
    const token = Symbol();

    blockers.current.set(token, description);

    if (blockers.current.size === 1) {
      window.addEventListener(BEFORE_UNLOAD_EVENT, handleBeforeUnload);
    }

    return () => {
      blockers.current.delete(token);

      if (blockers.current.size === 0) {
        window.removeEventListener(BEFORE_UNLOAD_EVENT, handleBeforeUnload);

        pendingAction.current = null;
        previousFocus.current = null;
        setIsOpen(false);
      }
    };
  }, [handleBeforeUnload]);

  const requestNavigation = useCallback(
    (action: NavigationAction) => {
      if (!isBlocked()) {
        action();
        return;
      }

      if (pendingAction.current !== null) return;

      const focusedElement = document.activeElement;
      previousFocus.current =
        focusedElement instanceof HTMLElement ? focusedElement : null;
      pendingAction.current = action;
      setDescription(Array.from(blockers.current.values()).at(-1));
      setIsOpen(true);
    },
    [isBlocked],
  );

  useEffect(
    () =>
      installBrowserHistoryGuard({
        isBlocked,
        requestNavigation,
      }),
    [isBlocked, requestNavigation],
  );

  function closeDialog() {
    pendingAction.current = null;
    setIsOpen(false);
  }

  function confirmNavigation() {
    const action = pendingAction.current;

    previousFocus.current = null;
    closeDialog();
    action?.();
  }

  function restoreFocus(event: Event) {
    const target = previousFocus.current;
    previousFocus.current = null;

    if (!target?.isConnected) return;

    event.preventDefault();
    target.focus({ preventScroll: true });
  }

  const value = useMemo(
    () => ({
      isBlocked,
      registerBlocker,
      requestNavigation,
    }),
    [isBlocked, registerBlocker, requestNavigation],
  );

  function handleOpenChange(open: boolean) {
    if (!open) closeDialog();
  }

  return {
    value,
    isOpen,
    description,
    handleOpenChange,
    confirmNavigation,
    restoreFocus,
  };
}
