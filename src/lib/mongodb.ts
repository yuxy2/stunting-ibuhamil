import { resolveSrv } from 'node:dns/promises';
import { MongoClient, Db } from 'mongodb';

const dbName = process.env.MONGODB_DB || 'sistem_pakar_stunting';

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getRawMongoUri(): string {
  const uri = process.env.MONGODB_URI;
  if (uri) return uri;

  const user = process.env.MONGODB_USERNAME;
  const pass = process.env.MONGODB_PASSWORD;
  if (user && pass) {
    return `mongodb+srv://${encodeURIComponent(user)}:${encodeURIComponent(
      pass
    )}@stunting.kyrkbo1.mongodb.net`;
  }

  throw new Error('Variabel environment MONGODB_URI belum dikonfigurasi pada .env.local');
}

/**
 * Mengonversi URI mongodb+srv:// menjadi format standar daftar shard mongodb://
 * menggunakan resolusi SRV langsung agar tidak terhambat timeout DNS TXT pada jaringan seluler/ISP.
 */
async function buildStandardUriFromSrv(uri: string): Promise<string> {
  if (!uri.startsWith('mongodb+srv://')) {
    return uri;
  }

  try {
    const parsed = new URL(uri);
    const srvRecords = await resolveSrv(`_mongodb._tcp.${parsed.hostname}`);
    if (!srvRecords || srvRecords.length === 0) {
      return uri;
    }

    const hosts = srvRecords
      .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name))
      .map((rec) => `${rec.name}:${rec.port}`)
      .join(',');

    const authPart = parsed.username
      ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@`
      : '';
    const pathname = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '/';

    const params = new URLSearchParams(parsed.search);
    if (!params.has('tls') && !params.has('ssl')) params.set('tls', 'true');
    if (!params.has('authSource')) params.set('authSource', 'admin');
    if (!params.has('retryWrites')) params.set('retryWrites', 'true');
    if (!params.has('w')) params.set('w', 'majority');

    return `mongodb://${authPart}${hosts}${pathname}?${params.toString()}`;
  } catch {
    return uri;
  }
}

async function createConnectedClient(): Promise<MongoClient> {
  const rawUri = getRawMongoUri();
  const resolvedUri = await buildStandardUriFromSrv(rawUri);

  const client = new MongoClient(resolvedUri, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000,
  });

  return client.connect();
}

export async function getMongoClient(): Promise<MongoClient> {
  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      global._mongoClientPromise = createConnectedClient().catch((err) => {
        global._mongoClientPromise = undefined;
        throw err;
      });
    }
    return global._mongoClientPromise;
  }

  return createConnectedClient();
}

export async function getDatabase(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(dbName);
}
