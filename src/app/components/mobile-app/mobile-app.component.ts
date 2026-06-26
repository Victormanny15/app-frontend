import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { DatabaseService } from '../../services/database.service';
import * as OTPAuth from 'otpauth';
import { BrowserMultiFormatReader } from '@zxing/library';
import { Capacitor } from '@capacitor/core';

@Component({
  selector: 'app-mobile-app',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './mobile-app.component.html',
  styleUrls: ['./mobile-app.component.scss']
})
export class MobileAppComponent implements OnInit, OnDestroy {
  hasPin: boolean = false;
  pinInput: string = '';
  pinError: boolean = false;
  isAuthenticated: boolean = false;
  isNative = Capacitor.isNativePlatform();

  activeTokens: { service: string, account: string, secret: string, totp: OTPAuth.TOTP, currentCode: string, progress: number }[] = [];
  
  isScanning: boolean = false;
  codeReader = new BrowserMultiFormatReader();
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;

  private intervalRef: any;

  constructor(private db: DatabaseService) {}

  ngOnInit() {
    this.hasPin = this.db.hasPin();
    this.loadTokens();
    this.startTotpTimer();
  }

  ngOnDestroy() {
    if (this.intervalRef) clearInterval(this.intervalRef);
    this.stopScanning();
  }

  handlePinSubmit() {
    if (!this.hasPin) {
      if (this.pinInput.length >= 4) {
        this.db.savePin(this.pinInput);
        this.hasPin = true;
        this.isAuthenticated = true;
        this.pinInput = '';
      } else {
        this.pinError = true;
      }
    } else {
      if (this.db.verifyPin(this.pinInput)) {
        this.isAuthenticated = true;
        this.pinInput = '';
        this.pinError = false;
      } else {
        this.pinError = true;
      }
    }
  }

  // Token management in local storage for mobile perspective
  private loadTokens() {
    const tokens = JSON.parse(localStorage.getItem('mobile_tokens') || '[]');
    this.activeTokens = tokens.map((t: any) => {
      const totp = new OTPAuth.TOTP({
        issuer: t.service,
        label: t.account,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: OTPAuth.Secret.fromBase32(t.secret)
      });
      return {
        ...t,
        totp,
        currentCode: totp.generate(),
        progress: this.calculateProgress()
      };
    });
  }

  private saveToken(service: string, account: string, secret: string) {
    const tokens = JSON.parse(localStorage.getItem('mobile_tokens') || '[]');
    tokens.push({ service, account, secret });
    localStorage.setItem('mobile_tokens', JSON.stringify(tokens));
    this.loadTokens();
  }

  startTotpTimer() {
    this.intervalRef = setInterval(() => {
      const progress = this.calculateProgress();
      this.activeTokens.forEach(t => {
        t.currentCode = t.totp.generate();
        t.progress = progress;
      });
    }, 1000);
  }

  calculateProgress(): number {
    const epoch = Math.floor(Date.now() / 1000);
    const step = 30;
    const remaining = step - (epoch % step);
    return (remaining / step) * 100;
  }

  startScanning() {
    this.isScanning = true;
    setTimeout(() => {
      this.codeReader.decodeFromVideoDevice(null, this.videoElement.nativeElement, (result, err) => {
        if (result) {
          const text = result.getText();
          if (text.startsWith('otpauth://totp/')) {
            this.processOtpAuthUrl(text);
          }
        }
      });
    }, 100); // Wait for view rendering
  }

  stopScanning() {
    this.isScanning = false;
    this.codeReader.reset();
  }

  processOtpAuthUrl(url: string) {
    try {
      const parsed = OTPAuth.URI.parse(url);
      if (parsed instanceof OTPAuth.TOTP) {
        this.saveToken(parsed.issuer || 'Unknown', parsed.label, parsed.secret.base32);
        this.stopScanning();
      }
    } catch (e) {
      console.error('Invalid QR', e);
    }
  }
}
