import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const notificationLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true, trim: true },
    referenceId: { type: String, required: true, trim: true },
    sentAt: { type: Date, default: () => new Date(), required: true },
  },
  { timestamps: false },
);

// Guarantees each (user, notification type, target entity) is only sent once.
notificationLogSchema.index({ userId: 1, type: 1, referenceId: 1 }, { unique: true });

export type NotificationLogDoc = InferSchemaType<typeof notificationLogSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const NotificationLog =
  mongoose.models.NotificationLog ||
  mongoose.model('NotificationLog', notificationLogSchema);
