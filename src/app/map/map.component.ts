// map.component.ts
import {
  Component,
  AfterViewInit,
  Input,
  OnChanges,
  SimpleChanges
} from '@angular/core';
import { HttpClient } from '@angular/common/http';

declare var google: any;

@Component({
  selector: 'app-map',
  template: `<div id="map" style="height: 600px; width: 100%;"></div>`
})
export class MapComponent implements AfterViewInit, OnChanges {
  @Input() zipCodes: string[] = ['10001','10002','10009','30301']; // Input ZIP code list from parent

  private map: any;
  private polygons: google.maps.Polygon[] = [];
  private geoapifyApiKey = '11046773c67347549015043bd3e471b2';

  constructor(private http: HttpClient) {}

  ngAfterViewInit(): void {
    this.initMap();

    // Optional default example ZIPs (for demo)
    if (this.zipCodes.length > 0) {
      this.highlightZipCodes(this.zipCodes, 'US');
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['zipCodes'] && this.zipCodes?.length > 0 && this.map) {
      this.highlightZipCodes(this.zipCodes, 'US');
    }
  }

  private initMap(): void {
    this.map = new google.maps.Map(document.getElementById('map'), {
      center: { lat: 39.8283, lng: -98.5795 }, // Center of USA
      zoom: 4
    });
  }

  private highlightZipCodes(zipList: string[], country: string): void {
    // Clear old polygons
    this.polygons.forEach(p => p.setMap(null));
    this.polygons = [];

    const bounds = new google.maps.LatLngBounds();

    zipList.forEach(zip => {
      const geocodeUrl = `https://api.geoapify.com/v1/geocode/search?text=${zip},${country}&format=json&apiKey=${this.geoapifyApiKey}`;

      this.http.get<any>(geocodeUrl).subscribe(geoRes => {
        if (geoRes.results && geoRes.results.length > 0) {
          const lat = geoRes.results[0].lat;
          const lon = geoRes.results[0].lon;

          const boundaryUrl = `https://api.geoapify.com/v1/boundaries/part-of?lat=${lat}&lon=${lon}&boundary=postal_code&geometry=geometry_1000&apiKey=${this.geoapifyApiKey}`;

          this.http.get<any>(boundaryUrl).subscribe(boundRes => {
            if (boundRes.features && boundRes.features.length > 0) {
              boundRes.features.forEach((feature: any) => {
                const geometryType = feature.geometry.type;
                const coordinates = feature.geometry.coordinates;

                const polygons = geometryType === 'Polygon' ? [coordinates] : coordinates;

                polygons.forEach((polygon: any) => {
                  polygon.forEach((ring: any) => {
                    const path = ring.map((pt: [number, number]) => {
                      const coord = { lat: pt[1], lng: pt[0] };
                      bounds.extend(coord);
                      return coord;
                    });

                    const poly = new google.maps.Polygon({
                      paths: path,
                      strokeColor: '#888888',
                      strokeOpacity: 0.8,
                      strokeWeight: 2,
                      fillColor: '#cccccc',
                      fillOpacity: 0.35,
                      map: this.map
                    });

                    this.polygons.push(poly);
                  });
                });
              });

              // Fit bounds after all ZIPs processed (optional delay or final check could be added here)
              this.map.fitBounds(bounds);
            } else {
              console.warn(`No boundary found for ZIP ${zip}`);
            }
          });
        } else {
          console.warn(`No geocode result for ZIP ${zip}`);
        }
      });
    });
  }
}
