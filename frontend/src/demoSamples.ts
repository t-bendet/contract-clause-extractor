// Only these reviewed pairs may enter the public bundle.
import type catalog from "../../samples/index.json";
import nda from "../../samples/sample_nda.txt?raw";
import hosting from "../../samples/cloud_city_hosting_agreement.txt?raw";
import escort from "../../samples/fellowship_escort_agreement.txt?raw";
import services from "../../samples/headmaster_services_agreement.txt?raw";
import coexistence from "../../samples/specter_litt_coexistence_agreement.txt?raw";
import ndaResult from "./generated/sample_nda.json";
import hostingResult from "./generated/cloud_city_hosting_agreement.json";
import escortResult from "./generated/fellowship_escort_agreement.json";
import servicesResult from "./generated/headmaster_services_agreement.json";
import coexistenceResult from "./generated/specter_litt_coexistence_agreement.json";

export const demoSamples = {
  sample_nda: { document: nda, response: ndaResult },
  cloud_city_hosting_agreement: { document: hosting, response: hostingResult },
  fellowship_escort_agreement: { document: escort, response: escortResult },
  headmaster_services_agreement: { document: services, response: servicesResult },
  specter_litt_coexistence_agreement: { document: coexistence, response: coexistenceResult },
} satisfies Record<keyof typeof catalog, { document: string; response: unknown }>;
