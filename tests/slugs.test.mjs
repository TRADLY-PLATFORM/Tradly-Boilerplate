import test from 'node:test'
import assert from 'node:assert/strict'
import { categorySlug, listingSlug } from '../src/lib/slugs.ts'

test('a category with a slug keeps it', () => {
  assert.equal(categorySlug({ id: 5, name: 'Hair Care', slug: 'hair-care' }), 'hair-care')
})

test('a category with an empty or missing slug is addressed by id and name, never an empty path', () => {
  assert.equal(categorySlug({ id: 90543442, name: 'Hair & Beauty', slug: '' }), '90543442-hair-beauty')
  assert.equal(categorySlug({ id: 7, name: 'Shoes' }), '7-shoes')
  assert.equal(categorySlug({ id: 9, name: '***', slug: '  ' }), '9')
})

test('two categories with empty slugs get different addresses (unique React keys)', () => {
  const a = categorySlug({ id: 1, name: 'A', slug: '' })
  const b = categorySlug({ id: 2, name: 'B', slug: '' })
  assert.notEqual(a, b)
})

test('a listing with an empty slug is addressed by its id', () => {
  assert.equal(listingSlug({ id: 662903308, slug: '' }), '662903308')
  assert.equal(listingSlug({ id: 1, slug: 'classic-manicure' }), 'classic-manicure')
})
