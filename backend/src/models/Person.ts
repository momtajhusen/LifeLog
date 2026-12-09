import { Schema, model, type InferSchemaType, type Types } from 'mongoose';

const personSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    relation: { type: String, trim: true },
    phone: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { timestamps: true },
);

export type PersonDoc = InferSchemaType<typeof personSchema> & { _id: Types.ObjectId };

export const Person = model('Person', personSchema);
