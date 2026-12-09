import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const pushTokenSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, trim: true },
    platform: {
      type: String,
      enum: ['android', 'ios', 'web'],
      required: true,
    },
    tokenType: {
      type: String,
      enum: ['fcm', 'expo'],
      default: 'fcm',
    },
    deviceId: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

pushTokenSchema.index({ userId: 1, token: 1 }, { unique: true });

export type PushTokenDoc = InferSchemaType<typeof pushTokenSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const PushToken =
  mongoose.models.PushToken || mongoose.model('PushToken', pushTokenSchema);
