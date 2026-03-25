<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSaleRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, string>|string>
     */
    public function rules(): array
    {
        return [
            'details' => ['required', 'array', 'min:1'],
            'details.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'details.*.quantity' => ['required', 'integer', 'min:1'],
        ];
    }

    /**
     * Custom validation messages.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'details.required' => 'La venta debe tener al menos un detalle.',
            'details.array' => 'El detalle de venta debe enviarse como un arreglo.',
            'details.min' => 'La venta debe tener al menos un producto.',
            'details.*.product_id.required' => 'El producto es obligatorio.',
            'details.*.product_id.integer' => 'El producto debe ser un número válido.',
            'details.*.product_id.exists' => 'El producto seleccionado no existe.',
            'details.*.quantity.required' => 'La cantidad es obligatoria.',
            'details.*.quantity.integer' => 'La cantidad debe ser un número entero.',
            'details.*.quantity.min' => 'La cantidad debe ser mayor a 0.',
        ];
    }
}