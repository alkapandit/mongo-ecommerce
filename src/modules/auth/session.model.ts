import { Schema, model, Types } from "mongoose";

/**
 * Persisted refresh-token sessions.
 *
 * MongoDB -- not Redis -- is the source of truth for refresh tokens, so a
 * Redis outage degrades caching only and never takes down login/refresh.
 *
 * `tokenHash` is a SHA-256 digest of the refresh token, not a bcrypt hash:
 * the token is a high-entropy JWT rather than a user-chosen password, so a
 * slow KDF buys nothing and a deterministic digest can be indexed and looked
 * up directly.
 *
 * Expiry is enforced twice on purpose. The TTL index lets Mongo reap old
 * documents, but its background task only runs about once a minute, so every
 * read also filters on `expiresAt` instead of trusting the sweep.
 */
const sessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    tokenHash: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// Mongo deletes the document once `expiresAt` passes.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type SessionDocument = InstanceType<typeof Session>;
export const Session = model("Session", sessionSchema, "sessions");
export type SessionId = Types.ObjectId;
