import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import sharp from "sharp";
import { fileURLToPath } from "url";
import { cloudStoragePlugin } from "@payloadcms/plugin-cloud-storage";
import { s3Adapter } from "./src/payload/storage/s3-adapter";
import { payloadRuntimeConfig } from "./src/config/runtime";
import { es } from "@payloadcms/translations/languages/es";
import { en } from "@payloadcms/translations/languages/en";
import { ProductVariants } from "./src/payload/collections/ProductVariants";

// Import collections
import { Users } from "./src/payload/collections/Users";
import { mediaCollection } from "./src/payload/collections/Media";
import { Products } from "./src/payload/collections/Products";
import { Categories } from "./src/payload/collections/Categories";
import { Orders } from "./src/payload/collections/Orders";
import { Cart } from "./src/payload/collections/Cart";

// Import globals
import { SiteSettings } from "./src/payload/globals/SiteSettings";
import { AboutPage } from "./src/payload/globals/AboutPage";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const runtime = payloadRuntimeConfig();
const media = mediaCollection(runtime.storage.driver === "local" ? runtime.storage.directory : undefined, runtime.mediaPublicURL);

export default buildConfig({
  serverURL: runtime.origin,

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

  collections: [Users, Products, ProductVariants, Categories, Orders, Cart, media],

  globals: [SiteSettings, AboutPage],

  editor: lexicalEditor({}),

  db: postgresAdapter({
    push: false,
    pool: {
      connectionString: runtime.databaseURI,
    },
  }),

  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },

  secret: runtime.payloadSecret,
  loggingLevels: { ValidationError: false, AuthenticationError: false, LockedAuth: false },
  logger: {
    options: {
      level: runtime.logLevel,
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

  plugins: runtime.storage.driver === "s3" ? [
    cloudStoragePlugin({
      collections: {
        media: {
          adapter: s3Adapter(runtime.storage),
          disableLocalStorage: true,
        },
      },
    }),
  ] : [],
});
