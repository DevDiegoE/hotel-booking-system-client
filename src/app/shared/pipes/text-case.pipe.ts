import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'textCase',
  standalone: true,
})
export class TextCasePipe implements PipeTransform {
  transform(
    value: string,
    caseType:
      | 'uppercase'
      | 'lowercase'
      | 'titlecase'
      | 'capitalize' = 'titlecase'
  ): string {
    if (!value) return '';

    switch (caseType) {
      case 'uppercase':
        return value.toUpperCase();
      case 'lowercase':
        return value.toLowerCase();
      case 'titlecase':
        return value.replace(
          /\w\S*/g,
          (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
        );
      case 'capitalize':
        return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
      default:
        return value;
    }
  }
}
