"use client";

import type { SharedCopy } from "@sovia/shared/i18n/copy";
import { stripSiteLocaleFromPath } from "@sovia/shared/i18n/site-routing";
import type { RouteItem } from "@sovia/shared/model/nav";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

type NavItems = ReadonlyArray<RouteItem>;

function pageState(path: string, href: string) {
  const section = stripSiteLocaleFromPath(href);
  if (path === section) return "page";
  if (section !== "/" && section !== "/lab" && path.startsWith(`${section}/`))
    return "location";
}

export function LayoutNav({
  navItems,
  label,
}: {
  navItems: NavItems;
  label: string;
}) {
  const path = stripSiteLocaleFromPath(usePathname());
  const [openHref, setOpenHref] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!openHref) return;
    function closeOutside(event: Event) {
      const current = navRef.current?.querySelector('[aria-expanded="true"]');
      if (
        event.target instanceof Node &&
        !current?.parentElement?.contains(event.target)
      )
        setOpenHref(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      navRef.current
        ?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')
        ?.focus();
      setOpenHref(null);
    }
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openHref]);

  return (
    <nav ref={navRef} aria-label={label} className="site-nav">
      {navItems.map((item, index) => {
        if (!item.children)
          return (
            <Link
              href={item.href}
              key={item.href}
              className="site-nav-link"
              aria-current={pageState(path, item.href)}
            >
              {item.label}
            </Link>
          );
        const open = openHref === item.href;
        const id = `${menuId}-${index}`;
        return (
          <div key={item.href} className="relative">
            <button
              type="button"
              className="site-nav-link"
              data-active={item.children.some((child) =>
                pageState(path, child.href),
              )}
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              onClick={() => setOpenHref(open ? null : item.href)}
            >
              {item.label}
              <ChevronDown aria-hidden size={14} />
            </button>
            {open && (
              <div id={id} className="site-popover">
                {item.children.map((child) => (
                  <Link
                    key={child.href}
                    href={child.href}
                    onClick={() => setOpenHref(null)}
                    prefetch={false}
                    aria-current={pageState(path, child.href)}
                  >
                    {child.label}
                    <ArrowUpRight aria-hidden size={14} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function LayoutNavMobile({
  navItems,
  navigation,
  brand,
}: {
  navItems: NavItems;
  navigation: SharedCopy["navigation"];
  brand: SharedCopy["brand"];
}) {
  const menuRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const dialog = menuRef.current;
    dialog?.showModal();
    const desktop = window.matchMedia("(min-width: 1024px)");
    function closeOnDesktop() {
      if (desktop.matches) dialog?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);
  const path = stripSiteLocaleFromPath(usePathname());
  const close = () => menuRef.current?.close();

  return (
    <div className="site-mobile-nav">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={navigation.openMenu}
        className="site-menu-toggle"
        onClick={() => setOpen(true)}
      >
        <Menu aria-hidden size={22} />
      </button>
      {open && (
        <dialog
          ref={menuRef}
          aria-label={navigation.mainLabel}
          className="site-menu-sheet"
          onClose={() => setOpen(false)}
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div>
            <div className="site-sheet-heading">
              <strong>{brand.title}</strong>
              <button
                className="site-menu-toggle"
                type="button"
                aria-label={navigation.closeMenu}
                onClick={close}
              >
                <X aria-hidden size={21} />
              </button>
            </div>
            <nav aria-label={navigation.mainLabel}>
              {navItems.map((item) => (
                <div key={item.href} className="site-sheet-section">
                  {item.children ? (
                    <>
                      <h2>{item.label}</h2>
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          prefetch={false}
                          aria-current={pageState(path, child.href)}
                          onClick={close}
                        >
                          {child.label}
                          <ArrowUpRight aria-hidden size={15} />
                        </Link>
                      ))}
                    </>
                  ) : (
                    <Link
                      href={item.href}
                      aria-current={pageState(path, item.href)}
                      onClick={close}
                    >
                      {item.label}
                      <ArrowUpRight aria-hidden size={15} />
                    </Link>
                  )}
                </div>
              ))}
            </nav>
          </div>
        </dialog>
      )}
    </div>
  );
}
