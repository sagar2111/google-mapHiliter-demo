import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
})
export class AppComponent {
  zipCodes: string[] = [];
  selectedZips: string = '';

  highlight() {
    this.zipCodes = this.selectedZips
      .split(',')
      .map(z => z.trim())
      .filter(z => z.length > 0);
  }
}
