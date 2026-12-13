// Capacidades comerciais. Preços, taxas e vigências são configurados no N2.
export type TMonetization =
  | { models: ["subscription"]; settlementMethods?: never }
  | {
      models: ["commission"] | ["subscription", "commission"] | ["commission", "subscription"];
      settlementMethods: ["split"] | ["monthlyInvoice"] | ["split", "monthlyInvoice"] | ["monthlyInvoice", "split"];
    };
