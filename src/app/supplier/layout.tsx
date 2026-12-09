import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import RoleShell, { NavItem } from "@/components/RoleShell";
import { AppLocaleProvider } from "@/components/AppLocale";
import { getAppLocale } from "@/lib/i18n/appLocale";

// Het menu in de taal van de leverancier (User.locale, keuze in het accountmenu).
const NAV_T = {
  nl: { websites: "Mijn websites", orders: "Orders", payouts: "Uitbetalingen", account: "Account", role: "Leverancier" },
  en: { websites: "My websites", orders: "Orders", payouts: "Payouts", account: "Account", role: "Supplier" },
};

export default async function SupplierLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "supplier") redirect("/login");
  const locale = await getAppLocale();
  const t = NAV_T[locale];

  const nav: NavItem[] = [
    { href: "/supplier", label: "Dashboard", icon: "LayoutDashboard" },
    { href: "/supplier/websites", label: t.websites, icon: "Globe2" },
    { href: "/supplier/orders", label: t.orders, icon: "ListOrdered" },
    { href: "/supplier/payouts", label: t.payouts, icon: "Wallet" },
    { href: "/supplier/account", label: t.account, icon: "User" },
  ];

  return (
    <AppLocaleProvider locale={locale}>
      <RoleShell
        navItems={nav}
        roleLabel={t.role}
        userName={session.user.companyName ?? session.user.name ?? ""}
        accountHref="/supplier/account"
        language={locale}
      >
        {children}
      </RoleShell>
    </AppLocaleProvider>
  );
}
