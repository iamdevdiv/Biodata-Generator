import mongoose from 'mongoose'

const marginSchema = new mongoose.Schema({
  top: { type: Number, default: 40 },
  bottom: { type: Number, default: 40 },
  left: { type: Number, default: 40 },
  right: { type: Number, default: 40 },
}, { _id: false })

const templateSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  // Stable identifier for bundled starter templates. Admin-uploaded templates do not need one.
  sourceId:    { type: String, unique: true, sparse: true },
  description: { type: String, trim: true },
  filePath:    { type: String, required: true },   // path in uploads/templates/
  fileUrl:     { type: String, required: true },   // public URL
  thumbnail:   { type: String },                   // URL for grid preview
  isPremium:   { type: Boolean, default: false },
  price:       { type: Number, default: 0 },        // 0 = free
  isEnabled:   { type: Boolean, default: true },
  tags:        [{ type: String }],
  sortOrder:   { type: Number, default: 0 },

  // Layout margins (pixels) — admin configures per template
  margins: { type: marginSchema, default: () => ({}) },

  // Field layout — JSON describing where each field is placed on the template
  // Example: { name: { x: 0.5, y: 0.12, fontSize: 18, align: 'center' }, ... }
  fieldLayout: { type: mongoose.Schema.Types.Mixed, default: {} },

  // Image dimensions
  width:  { type: Number },
  height: { type: Number },

}, { timestamps: true })

export default mongoose.model('Template', templateSchema)
