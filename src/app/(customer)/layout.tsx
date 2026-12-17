import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import RoleShell, { NavItem } from "@/components/RoleShell";
import { expiringSoonWhere } from "@/lib/customerOverview";
import { getMenuColors } from "@/lib/siteSettings";
import { unreadForCustomerWhere } from "@/lib/orderMessages";
import { awaitingContentWhere } from "@/lib/awaitingContent";
import { reachableNow, whatsappDigits, whatsappUrl } from "@/lib/contact";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { AppLocaleProvider } from "@/components/AppLocale";

const NAV_T = {
  nl: {
    dashboard: "Dashboard",
    buy: "Links kopen",
    manage: "Beheren",
    admin: "Administratie",
    marketplace: "Marketplace",
    orders: "Mijn orders",
    cart: "Winkelmandje",
    invoices: "Facturen",
    account: "Account",
    ai: "AI-koppeling",
  },
  en: {
    dashboard: "Dashboard",
    buy: "Buy links",
    manage: "Manage",
    admin: "Administration",
    marketplace: "Marketplace",
    orders: "My orders",
    cart: "Cart",
    invoices: "Invoices",
    account: "Account",
    ai: "AI connection",
  },
};

// Middleware blokkeert de verkeerde rol al, maar een server-side check hier
// is een bewuste tweede verdedigingslinie — een layout die zelf ook
// controleert is robuuster tegen toekomstige wijzigingen in de middleware.
export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "customer") redirect("/login");

  const [
    locale,
    cartCount,
    expiringCount,
    unreadMessages,
    settings,
    colors,
    toFillCount,
  ] = await Promise.all([
    getAppLocale(),
    prisma.orderItem.count({
      where: { order: { customerId: session.user.id, status: "NEW" } },
    }),
    prisma.orderItem.count({ where: expiringSoonWhere(session.user.id) }),
    prisma.orderMessage.count({
      where: unreadForCustomerWhere(session.user.id),
    }),
    prisma.siteSettings.findUnique({
      where: { id: 1 },
      select: { sellerEmail: true, whatsappNumber: true, mcpEnabled: true },
    }),
    getMenuColors(),
    prisma.orderItem.count({ where: awaitingContentWhere(session.user.id) }),
  ]);

  const t = NAV_T[locale];
  const nav: NavItem[] = [
    { href: "/dashboard", label: t.dashboard, icon: "LayoutDashboard" },
    // Iedereen gebruikt dezelfde flow (blog + homepage via tabs): een bureau
    // bestelt op rekening, een reguliere klant rekent direct af. De oude losse
    // marketplace blijft als fallback bestaan op /marketplace, maar staat niet
    // meer in het menu.
    {
      section: t.buy,
      sectionColor: colors.buy,
      href: "/dashboard/marketplace",
      label: t.marketplace,
      icon: "FileText",
    },
    {
      section: t.manage,
      sectionColor: colors.manage,
      href: "/dashboard/orders",
      label: t.orders,
      icon: "Package",
      badge: expiringCount + unreadMessages + toFillCount,
    },
    // AI-koppeling (MCP): alleen in het menu als de admin hem aan heeft gezet.
    ...(settings?.mcpEnabled
      ? [{ section: t.manage, sectionColor: colors.manage, href: "/dashboard/ai", label: t.ai, icon: "Bot" as const }]
      : []),
    {
      section: t.admin,
      sectionColor: colors.admin,
      // De cart IS de bestelling-in-wording in de flow, dus de badge brengt je
      // terug in Marketplace om verder te gaan waar je gebleven was.
      href: "/dashboard/marketplace",
      label: t.cart,
      icon: "ShoppingCart",
      badge: cartCount,
      badgeTopOnly: true,
    },
    {
      section: t.admin,
      sectionColor: colors.admin,
      href: "/dashboard/invoices",
      label: t.invoices,
      icon: "Receipt",
    },
    {
      section: t.admin,
      sectionColor: colors.admin,
      href: "/dashboard/account",
      label: t.account,
      icon: "User",
    },
  ];

  const whatsappNumber = whatsappDigits(settings?.whatsappNumber ?? "");

  return (
    <AppLocaleProvider locale={locale}>
      <RoleShell
        navItems={nav}
        userName={session.user.companyName ?? session.user.name ?? ""}
        accountHref="/dashboard/account"
        helpEmail={settings?.sellerEmail || undefined}
        whatsapp={
          whatsappNumber
            ? { url: whatsappUrl(whatsappNumber), reachable: reachableNow() }
            : undefined
        }
        language={locale}
      >
        {children}
      </RoleShell>
    </AppLocaleProvider>
  );
}
