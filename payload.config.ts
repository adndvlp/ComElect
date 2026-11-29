import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import sharp from "sharp";
import { fileURLToPath } from "url";
import { cloudStoragePlugin } from "@payloadcms/plugin-cloud-storage";
import { r2Adapter } from "./src/payload/storage/r2Adapter";
import { es } from "@payloadcms/translations/languages/es";
import { en } from "@payloadcms/translations/languages/en";
import { ProductVariants } from "./src/payload/collections/ProductVariants";

// Import collections
import { Users } from "./src/payload/collections/Users";
import { Media } from "./src/payload/collections/Media";
import { Products } from "./src/payload/collections/Products";
import { Categories } from "./src/payload/collections/Categories";
import { Orders } from "./src/payload/collections/Orders";
import { Cart } from "./src/payload/collections/Cart";

// Import globals
import { SiteSettings } from "./src/payload/globals/SiteSettings";
import { AboutPage } from "./src/payload/globals/AboutPage";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const payloadSecret = process.env.PAYLOAD_SECRET ?? "";
if (!payloadSecret || (process.env.NODE_ENV === "production" && payloadSecret.length < 32)) {
  throw new Error("Configura PAYLOAD_SECRET antes de iniciar la aplicación.");
}
const appURL = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
if (process.env.NODE_ENV === "production" && !appURL) {
  throw new Error("Configura APP_URL antes de iniciar la aplicación.");
}
const publicURL = new URL(appURL || "http://localhost:3000");
if (publicURL.protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]"].includes(publicURL.hostname)
  && process.env.NODE_ENV === "production") {
  throw new Error("APP_URL debe usar HTTPS.");
}

export default buildConfig({
  serverURL: publicURL.origin,

  admin: {
    user: "users",
    components: { beforeDashboard: ["@/src/payload/components/StoreChecklist"] },
    meta: {
      titleSuffix: "- ComElect",
    },
  },

  i18n: {
    supportedLanguages: { es, en },
    fallbackLanguage: "es",
  },

  collections: [Users, Products, ProductVariants, Categories, Orders, Cart, Media],

  globals: [SiteSettings, AboutPage],

  editor: lexicalEditor({}),

  db: postgresAdapter({
    push: false,
    pool: {
      connectionString: process.env.DATABASE_URI,
    },
  }),

  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },

  secret: payloadSecret,
  loggingLevels: { ValidationError: false, AuthenticationError: false, LockedAuth: false },
  logger: {
    options: {
      hooks: {
        logMethod(args, method) {
          const entry = args[0];
          if (entry && typeof entry === "object" && "err" in entry) {
            method.call(this, "Payload operation failed");
            return;
          }
          method.apply(this, args);
        },
      },
    },
  },
  sharp,
  email: () => ({
    name: "disabled",
    defaultFromAddress: "no-reply@example.invalid",
    defaultFromName: "ComElect",
    async sendEmail() {
      throw new Error("El envío de correo no está configurado.");
    },
  }),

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
