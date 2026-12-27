// The sectors of seeds/, as the server bundles them: imported one by one, so the build carries
// each file. sectors.test.ts keeps this list the same as the directory.

import cybersecurity from "@/seeds/cybersecurity.json";
import enterprise from "@/seeds/enterprise.json";
import financialServices from "@/seeds/financial-services.json";
import government from "@/seeds/government.json";
import healthcareLifeSciences from "@/seeds/healthcare-life-sciences.json";
import higherEducation from "@/seeds/higher-education.json";
import k12 from "@/seeds/k-12.json";
import legal from "@/seeds/legal.json";
import manufacturing from "@/seeds/manufacturing.json";
import nonprofit from "@/seeds/nonprofit.json";
import smallBusiness from "@/seeds/small-business.json";

/** One seed item: a library id and what its vendor issued, secrets as ${NAME}. */
export type SeedItem = {
  system: string;
  name?: string;
  baseUrl?: string;
  tokenUrl?: string;
  scope?: string;
  clientId?: string;
  clientSecret?: string;
  refreshToken?: string;
  key?: string;
  only?: string[];
};

/** A sector: its systems, and one MCP server named after it. */
export type Sector = { sector: string; name: string; summary: string; systems: SeedItem[] };

export const sectors: Sector[] = [
  cybersecurity,
  enterprise,
  financialServices,
  government,
  healthcareLifeSciences,
  higherEducation,
  k12,
  legal,
  manufacturing,
  nonprofit,
  smallBusiness,
];
