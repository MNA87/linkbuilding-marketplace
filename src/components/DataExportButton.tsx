export default function DataExportButton({ locale = "nl" }: { locale?: "nl" | "en" }) {
  return (
    <a href="/api/account/export" className="text-sm text-brand hover:underline">
      {locale === "en" ? "Download my data (JSON)" : "Download mijn gegevens (JSON)"}
    </a>
  );
}
