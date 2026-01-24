import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import { fileURLToPath } from "url";
import { cloudStoragePlugin } from "@payloadcms/plugin-cloud-storage";
import { r2Adapter } from "./src/payload/storage/r2Adapter";
import { es } from "@payloadcms/translations/languages/es";

// Import collections
import { Users } from "./src/payload/collections/Users";
import { Media } from "./src/payload/collections/Media";
import { Products } from "./src/payload/collections/Products";
import { Categories } from "./src/payload/collections/Categories";
import { Orders } from "./src/payload/collections/Orders";
import { RestorationOrders } from "./src/payload/collections/RestorationOrders";
import { Cart } from "./src/payload/collections/Cart";

// Import globals
import { SiteSettings } from "./src/payload/globals/SiteSettings";
import { AboutPage } from "./src/payload/globals/AboutPage";
import { RestauracionPage } from "./src/payload/globals/RestauracionPage";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",

  admin: {
    user: "users",
    meta: {
      titleSuffix: "- MR.V Admin",
    },
  },

  i18n: {
    supportedLanguages: { es },
  },

  collections: [
    Users,
    Products,
    Categories,
    Orders,
    RestorationOrders,
    Cart,
    Media,
  ],

  globals: [SiteSettings, AboutPage, RestauracionPage],

  editor: lexicalEditor({}),

  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI,
    },
  }),

  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },

  secret: process.env.PAYLOAD_SECRET || "",

  upload: {
    limits: {
      fileSize: 5000000,
    },
  },

  plugins: [
    cloudStoragePlugin({
      collections: {
        media: {
          adapter: r2Adapter(),
          disableLocalStorage: true,
          disablePayloadAccessControl: true,
        },
      },
    }),
  ],
});
