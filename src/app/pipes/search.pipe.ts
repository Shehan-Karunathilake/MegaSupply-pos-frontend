import { Pipe, PipeTransform } from '@angular/core';

/**
 * A custom Angular Pipe designed to filter arrays of objects based on a dynamic search string.
 * It performs a case-insensitive, deep-text search across all object properties.
 * * @author K.A.S.S. Karunathillake (Reg: 123598878)
 */
@Pipe({
  name: 'search',
  standalone: true,
})
export class SearchPipe implements PipeTransform {
  /**
   * Transforms the input array by filtering out items that do not match the search text.
   * * @param items The original array of data objects (e.g., mobile phones, accessories).
   * @param searchText The dynamic query string typed by the user.
   * @returns A filtered array containing only the matching objects.
   */
  transform(items: any[], searchText: string): any[] {
    // Return empty array if no items exist
    if (!items) return [];

    // Return original array if search text is empty
    if (!searchText) return items;

    // Convert search query to lowercase for case-insensitive comparison
    searchText = searchText.toLowerCase();

    // Filter items by converting each object to a string and checking for the query
    return items.filter((item) => {
      return JSON.stringify(item).toLowerCase().includes(searchText);
    });
  }
}
