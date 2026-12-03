// src/app/models/api-response.model.ts
export interface ApiCollectionResponse<T> {
  message?: string;
  data: T[];
}

export interface ApiItemResponse<T> {
  message?: string;
  data: T;
}