import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface RouterContextValue {
  pathname: string;
  navigate: (to: string) => void;
  pendingFiles: File[];
  setPendingFiles: (files: File[]) => void;
  consumePendingFiles: () => File[];
}

const RouterContext = createContext<RouterContextValue | null>(null);

function normalizePathname(raw: string): string {
  const pathOnly = raw.split('?')[0].split('#')[0];
  if (!pathOnly || pathOnly === '/') return '/';
  return pathOnly.replace(/\/+$/, '') || '/';
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePathname(window.location.pathname),
  );
  const [pendingFiles, setPendingFilesState] = useState<File[]>([]);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const [pathPart, hashPart] = to.split('#');
    const nextPath = normalizePathname(pathPart || '/');
    const currentPath = normalizePathname(window.location.pathname);

    if (nextPath !== currentPath) {
      window.history.pushState({}, '', to);
      setPathname(nextPath);
    }

    if (hashPart) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const setPendingFiles = useCallback((files: File[]) => {
    setPendingFilesState(files);
  }, []);

  const consumePendingFiles = useCallback(() => {
    let captured: File[] = [];
    setPendingFilesState((prev) => {
      captured = prev;
      return [];
    });
    return captured;
  }, []);

  return (
    <RouterContext.Provider
      value={{ pathname, navigate, pendingFiles, setPendingFiles, consumePendingFiles }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { navigate } = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
