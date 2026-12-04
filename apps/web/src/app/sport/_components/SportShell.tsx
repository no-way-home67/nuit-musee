"use client";

// Port of smart-web's App.jsx state: language, theme, accessibility, profile, cart and panels.
// Everything that used to live in the FastAPI JSON files (accounts, sessions, carts, orders) is kept
// in localStorage here: this is a prototype and the museum runs on a read-only serverless host.
// No password is ever asked or stored: a "profile" is only reading preferences for the adaptive page.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartItemRef, Lang, Order, VisitorProfile } from "../_lib/types";
import { priceCart } from "./api";
import { translator, type T } from "./i18n";
import { DEMO_PROFILES, PERSONAS, visitorOf, type Profile } from "./personas";
import { load, newId, remove, save } from "./storage";
import Header from "./Header";
import A11yPanel from "./A11yPanel";
import AccountModal from "./AccountModal";
import AccountPanel from "./AccountPanel";
import CartDrawer from "./CartDrawer";

export interface A11y {
  scale: "default" | "large" | "extra_large";
  contrast: boolean;
  easy: boolean;
  reduceMotion: boolean;
  audio?: boolean;
}

const DEFAULT_A11Y: A11y = { scale: "default", contrast: false, easy: false, reduceMotion: false };
type Panel = "login" | "account" | "cart" | null;

interface SportContextValue {
  t: T;
  lang: Lang;
  theme: "light" | "dark";
  a11y: A11y;
  setA11y: (update: (cur: A11y) => A11y) => void;
  ready: boolean;
  profile: Profile | null;
  visitor: VisitorProfile | null;
  shownName: string | null;
  cartItems: CartItemRef[];
  addToCart: (productId: string, variantId: string) => Promise<void>;
  setPageTitle: (title: string | null) => void;
}

const SportContext = createContext<SportContextValue | null>(null);

export function useSport(): SportContextValue {
  const ctx = useContext(SportContext);
  if (!ctx) throw new Error("useSport must be used inside <SportShell>");
  return ctx;
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export const ordersKey = (profileId: string) => `sd.orders.${profileId}`;

export default function SportShell({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Lang>("fr");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [a11y, setA11yState] = useState<A11y>(DEFAULT_A11Y);
  const [personaId, setPersonaId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<CartItemRef[]>([]);
  const [panel, setPanel] = useState<Panel>(null);
  const [cartVersion, setCartVersion] = useState(0);
  const [pageTitle, setPageTitle] = useState<string | null>(null);

  // Read the stored state once, after hydration (the server always renders the defaults).
  useEffect(() => {
    const savedTheme = load<string | null>("sd.theme", null);
    setLang(load<Lang>("sd.lang", "fr") === "en" ? "en" : "fr");
    setTheme(savedTheme === "dark" || savedTheme === "light" ? savedTheme : window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setA11yState({ ...DEFAULT_A11Y, reduceMotion: prefersReducedMotion(), ...load<Partial<A11y>>("sd.a11y", {}) });
    const savedPersona = load<string | null>("sd.persona", null);
    setPersonaId(savedPersona && DEMO_PROFILES[savedPersona] ? savedPersona : null);
    const savedProfiles = load<Profile[]>("sd.profiles", []);
    setProfiles(Array.isArray(savedProfiles) ? savedProfiles : []);
    setProfileId(load<string | null>("sd.profileId", null));
    const savedCart = load<CartItemRef[]>("sd.cart", []);
    setCartItems(Array.isArray(savedCart) ? savedCart : []);
    setReady(true);
  }, []);

  useEffect(() => { if (ready) save("sd.lang", lang); }, [ready, lang]);
  useEffect(() => { if (ready) save("sd.theme", theme); }, [ready, theme]);
  useEffect(() => { if (ready) save("sd.a11y", a11y); }, [ready, a11y]);
  useEffect(() => { if (ready) save("sd.persona", personaId); }, [ready, personaId]);
  useEffect(() => { if (ready) save("sd.profiles", profiles); }, [ready, profiles]);
  useEffect(() => { if (ready) save("sd.profileId", profileId); }, [ready, profileId]);
  useEffect(() => { if (ready) save("sd.cart", cartItems); }, [ready, cartItems]);

  const t = useMemo(() => translator(lang), [lang]);
  // A profile created on this device wins over the demo personas.
  const localProfile = profiles.find((p) => p.id === profileId) ?? null;
  const profile = localProfile ?? (personaId ? DEMO_PROFILES[personaId] ?? null : null);
  const visitor = useMemo(() => visitorOf(profile), [profile]);
  const persona = PERSONAS.find((p) => p.id === personaId) ?? PERSONAS[0];
  const shownName = localProfile ? localProfile.display_name : persona.id ? persona.name : null;

  const setA11y = useCallback((update: (cur: A11y) => A11y) => setA11yState(update), []);

  // Accessibility settings stored in the profile are applied when it becomes active.
  const activeId = profile?.id ?? null;
  useEffect(() => {
    if (!activeId) return;
    const acc = (profiles.find((p) => p.id === activeId) ?? DEMO_PROFILES[activeId])?.accessibility;
    if (!acc) return;
    setA11yState((cur) => ({ ...cur, easy: Boolean(acc.simplified_reading), scale: acc.text_scale || cur.scale, audio: Boolean(acc.audio_descriptions) }));
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshCart = useCallback(() => setCartVersion((v) => v + 1), []);

  const addToCart = useCallback(
    async (productId: string, variantId: string) => {
      const existing = cartItems.find((i) => i.product_id === productId && i.variant_id === variantId);
      if (existing && existing.quantity + 1 > 99) throw new Error("Cart item quantity cannot exceed 99.");
      const next = existing
        ? cartItems.map((i) => (i === existing ? { ...i, quantity: i.quantity + 1 } : i))
        : [...cartItems, { item_id: newId("item"), product_id: productId, variant_id: variantId, quantity: 1 }];
      // The server checks the variant (exists, sellable online, priced) before it enters the cart.
      await priceCart(next, visitor, lang, { product_id: productId, variant_id: variantId });
      setCartItems(next);
      refreshCart();
    },
    [cartItems, visitor, lang, refreshCart],
  );

  const onProfileCreated = (p: Profile) => {
    setProfiles((cur) => [...cur.filter((x) => x.id !== p.id), p]);
    setProfileId(p.id);
    if (p.preferred_language === "en" || p.preferred_language === "fr") setLang(p.preferred_language);
    setPanel(null);
  };
  const chooseLocal = (id: string) => {
    setProfileId(id);
    setPanel(null);
  };
  const chooseDemo = (id: string | null) => {
    setProfileId(null);
    setPersonaId(id);
    setPanel(null);
  };
  const updateProfile = (patch: Partial<Profile>) => {
    if (!localProfile) return;
    setProfiles((cur) => cur.map((p) => (p.id === localProfile.id ? { ...p, ...patch } : p)));
  };
  const leaveProfile = () => {
    setProfileId(null);
    setPanel(null);
  };
  const deleteProfile = () => {
    if (!localProfile) return;
    remove(ordersKey(localProfile.id));
    setProfiles((cur) => cur.filter((p) => p.id !== localProfile.id));
    setProfileId(null);
    setPanel(null);
  };
  const onOrdered = (order: Order) => {
    if (profile) save(ordersKey(profile.id), [order, ...load<Order[]>(ordersKey(profile.id), [])].slice(0, 20));
    setCartItems([]);
  };

  const ctx: SportContextValue = { t, lang, theme, a11y, setA11y, ready, profile, visitor, shownName, cartItems, addToCart, setPageTitle };
  const cartCount = cartItems.reduce((n, i) => n + i.quantity, 0);
  const dark = theme === "dark" && !a11y.contrast; // high contrast always wins over the dark theme
  const rootClass = ["sport-root", a11y.contrast ? "hc" : "", a11y.easy ? "easy" : "", a11y.reduceMotion ? "calm" : ""].filter(Boolean).join(" ");

  return (
    <SportContext.Provider value={ctx}>
      <div className={rootClass} lang={lang} data-theme={dark ? "dark" : "light"} data-scale={a11y.scale}>
        <a className="skip-link" href="#sport-main">{t("skipToContent")}</a>
        <Header
          t={t}
          lang={lang}
          setLang={setLang}
          pageTitle={pageTitle}
          personaId={personaId}
          setPersonaId={chooseDemo}
          theme={theme}
          setTheme={setTheme}
          user={localProfile}
          cartCount={cartCount}
          onOpenAccount={() => setPanel(localProfile ? "account" : "login")}
          onOpenCart={() => setPanel("cart")}
        />

        {children}

        {panel === "login" && (
          <AccountModal
            t={t}
            lang={lang}
            profiles={profiles}
            activeId={profile?.id ?? null}
            onClose={() => setPanel(null)}
            onCreate={onProfileCreated}
            onChooseLocal={chooseLocal}
            onChooseDemo={chooseDemo}
          />
        )}
        {panel === "account" && localProfile && (
          <AccountPanel t={t} user={localProfile} onUpdate={updateProfile} onLeave={leaveProfile} onDelete={deleteProfile} onClose={() => setPanel(null)} />
        )}
        {panel === "cart" && (
          <CartDrawer
            t={t}
            lang={lang}
            items={cartItems}
            setItems={(items) => { setCartItems(items); refreshCart(); }}
            visitor={visitor}
            hasProfile={Boolean(profile)}
            version={cartVersion}
            onOrdered={onOrdered}
            onClose={() => setPanel(null)}
          />
        )}

        <footer className="footer">
          <A11yPanel t={t} a11y={a11y} setA11y={setA11y} />
          <p className="small muted">{t("footer")}</p>
        </footer>
      </div>
    </SportContext.Provider>
  );
}
