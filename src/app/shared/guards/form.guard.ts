import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';

export interface CanDeactivateComponent {
  canDeactivate(): boolean;
}

export const FormGuard: CanDeactivateFn<CanDeactivateComponent> = (
  component
) => {
  if (component && typeof component.canDeactivate === 'function') {
    return component.canDeactivate();
  }
  return true;
};
