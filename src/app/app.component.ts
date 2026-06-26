import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { WebPortalComponent } from './components/web-portal/web-portal.component';
import { MobileAppComponent } from './components/mobile-app/mobile-app.component';
import { Capacitor } from '@capacitor/core';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, IonicModule, WebPortalComponent, MobileAppComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'Authenticator';
  isNative = Capacitor.isNativePlatform();
  currentView: 'WEB' | 'MOVIL' = this.isNative ? 'MOVIL' : 'WEB';

  toggleView() {
    this.currentView = this.currentView === 'WEB' ? 'MOVIL' : 'WEB';
  }
}
