import { prisma } from "@/lib/prisma";
import { DEFAULT_BUTTON_COLORS, type ButtonColors } from "@/lib/buttonColors";
import { DEFAULT_MENU_COLORS, safeMenuColors, type MenuColors } from "@/lib/menuColors";

export async function getNoindexEnabled(): Promise<boolean> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  return settings?.noindexEnabled ?? true;
}

export async function setNoindexEnabled(enabled: boolean): Promise<void> {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, noindexEnabled: enabled },
    update: { noindexEnabled: enabled },
  });
}

export async function getAutoPublishEnabled(): Promise<boolean> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  return settings?.autoPublishEnabled ?? false;
}

export async function setAutoPublishEnabled(enabled: boolean): Promise<void> {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, autoPublishEnabled: enabled },
    update: { autoPublishEnabled: enabled },
  });
}

export async function setAlertMailsEnabled(enabled: boolean): Promise<void> {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, alertMailsEnabled: enabled },
    update: { alertMailsEnabled: enabled },
  });
}

export async function getButtonColors(): Promise<ButtonColors> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  if (!settings) return DEFAULT_BUTTON_COLORS;
  return { pay: settings.payButtonColor, primary: settings.primaryButtonColor, primaryFilled: settings.primaryButtonFilled };
}

export async function setButtonColors(colors: ButtonColors): Promise<void> {
  const data = { payButtonColor: colors.pay, primaryButtonColor: colors.primary, primaryButtonFilled: colors.primaryFilled };
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
}

export async function getLogoDataUrl(): Promise<string> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 }, select: { logoDataUrl: true } });
  return settings?.logoDataUrl ?? "";
}

export async function setLogoDataUrl(dataUrl: string): Promise<void> {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, logoDataUrl: dataUrl },
    update: { logoDataUrl: dataUrl },
  });
}

export async function getMenuColors(): Promise<MenuColors> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  if (!settings) return DEFAULT_MENU_COLORS;
  return safeMenuColors({ buy: settings.menuColorBuy, manage: settings.menuColorManage, admin: settings.menuColorAdmin });
}

export async function setMenuColors(colors: MenuColors): Promise<void> {
  const data = { menuColorBuy: colors.buy, menuColorManage: colors.manage, menuColorAdmin: colors.admin };
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
}

/** AI-koppeling (MCP) aan of uit; uit = /api/mcp weigert elke sleutel. */
export async function getMcpEnabled(): Promise<boolean> {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 }, select: { mcpEnabled: true } });
  return settings?.mcpEnabled ?? false;
}

export async function setMcpEnabled(enabled: boolean): Promise<void> {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, mcpEnabled: enabled },
    update: { mcpEnabled: enabled },
  });
}
