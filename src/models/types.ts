export type MediaAsset = {
  secureUrl: string;
  publicId?: string;
  resourceType?: string;
};

export type FormFieldType =
  | "text"
  | "email"
  | "phone"
  | "number"
  | "select"
  | "radio"
  | "checkbox"
  | "textarea";

export type FormField = {
  id: string;
  type: FormFieldType;
  label: string;
  placeholder?: string;
  helpText?: string;
  required: boolean;
  options: string[];
  order: number;
};
