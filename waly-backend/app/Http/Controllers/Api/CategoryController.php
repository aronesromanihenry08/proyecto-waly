<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    /**
     * Lista todas las categorías.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Category::query()->orderBy('id', 'asc');

        if (!$request->has('all')) {
            $query->where('is_active', true);
        }

        $categories = $query->get();

        return response()->json([
            'data' => $categories,
        ]);
    }

    /**
     * Guarda una nueva categoría.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'description' => ['nullable', 'string'],
            'business_line' => ['nullable', 'string', Rule::in(['emoliente', 'recreo', 'naturales'])],
        ], [
            'name.required' => 'El nombre de la categoría es obligatorio.',
            'name.unique' => 'Ya existe una categoría con ese nombre.',
        ]);

        $validated['business_line'] = $validated['business_line'] ?? 'naturales';

        $category = Category::create($validated);

        return response()->json([
            'message' => 'Categoría creada correctamente.',
            'data' => $category,
        ], 201);
    }

    /**
     * Actualiza una categoría.
     */
    public function update(Request $request, Category $category): JsonResponse
    {
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'name')->ignore($category->id),
            ],
            'description' => ['nullable', 'string'],
            'business_line' => ['nullable', 'string', Rule::in(['emoliente', 'recreo', 'naturales'])],
        ], [
            'name.required' => 'El nombre de la categoría es obligatorio.',
            'name.unique' => 'Ya existe una categoría con ese nombre.',
        ]);

        if (empty($validated['business_line'])) {
            $validated['business_line'] = $category->business_line ?: 'naturales';
        }

        $category->update($validated);

        return response()->json([
            'message' => 'Categoría actualizada correctamente.',
            'data' => $category,
        ]);
    }

    /**
     * Cambia el estado de activo/inactivo de una categoría.
     * Inhabilita también en cascada sus productos si se deshabilita la categoría.
     */
    public function toggleStatus(Category $category): JsonResponse
    {
        $category->is_active = !$category->is_active;
        $category->save();

        if (!$category->is_active) {
            // Inhabilitar en cascada
            $category->products()->update(['is_active' => false]);
        }

        return response()->json([
            'message' => 'Estado de la categoría actualizado correctamente.',
            'data' => $category
        ]);
    }

    /**
     * Elimina una categoría.
     */
    public function destroy(Category $category): JsonResponse
    {
        $category->delete();

        return response()->json([
            'message' => 'Categoría eliminada correctamente.',
        ]);
    }
}