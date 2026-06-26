import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { DatabaseService, AuthenticatorConfig } from '../../services/database.service';
import { v4 as uuidv4 } from 'uuid';
import * as OTPAuth from 'otpauth';
import { QRCodeComponent } from 'angularx-qrcode';

@Component({
  selector: 'app-web-portal',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, QRCodeComponent],
  templateUrl: './web-portal.component.html',
  styleUrls: ['./web-portal.component.scss']
})
export class WebPortalComponent implements OnInit {
  serviceName: string = 'Servicio Demo';
  accountName: string = 'usuario@empresa.com';
  
  registrations: AuthenticatorConfig[] = [];
  
  currentRegistration: AuthenticatorConfig | null = null;
  qrCodeUrl: string = '';
  
  verificationCode: string = '';
  verificationError: boolean = false;
  
  isConnected: boolean = true;

  constructor(private db: DatabaseService) {}

  ngOnInit() {
    this.loadRegistrations();
    // Start polling to see if status changes (simulate real-time update if another tab updates it)
    setInterval(() => {
      this.loadRegistrations();
    }, 2000);
  }

  loadRegistrations() {
    this.db.getAll().subscribe({
      next: (data) => {
        this.registrations = data;
        this.isConnected = true;
      },
      error: () => {
        this.isConnected = false;
      }
    });
  }

  generateQR() {
    try {
      if (!this.serviceName || !this.accountName) {
        alert("Faltan datos");
        return;
      }

      // Generate a random Base32 secret for TOTP
      const secret = new OTPAuth.Secret({ size: 20 });
      
      let totp = new OTPAuth.TOTP({
        issuer: this.serviceName,
        label: this.accountName,
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        secret: secret
      });

      this.qrCodeUrl = totp.toString();

      const newConfig: AuthenticatorConfig = {
        id: uuidv4(),
        service: this.serviceName,
        account: this.accountName,
        secret: secret.base32,
        createdAt: new Date().toISOString(),
        status: 'Pendiente'
      };

      this.db.save(newConfig).subscribe({
        next: () => {
          this.currentRegistration = newConfig;
          this.loadRegistrations();
        },
        error: (err) => {
          const serverError = err.error?.error || err.message;
          alert("Error del servidor: " + serverError);
        }
      });
    } catch (e: any) {
      alert("Error ejecutando generateQR: " + e.message);
    }
  }

  verifyCode() {
    if (!this.currentRegistration || !this.verificationCode) return;

    let totp = new OTPAuth.TOTP({
      issuer: this.currentRegistration.service,
      label: this.currentRegistration.account,
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(this.currentRegistration.secret)
    });

    const delta = totp.validate({ token: this.verificationCode, window: 1 });
    
    if (delta !== null) {
      // Success
      this.db.updateStatus(this.currentRegistration.id, 'Activo').subscribe(() => {
        this.currentRegistration = null;
        this.verificationCode = '';
        this.verificationError = false;
        this.loadRegistrations();
      });
    } else {
      // Error
      this.verificationError = true;
    }
  }

  revoke(id: string) {
    this.db.updateStatus(id, 'Revocado').subscribe(() => {
      this.loadRegistrations();
    });
  }

  deleteRecord(id: string) {
    if (confirm("¿Estás seguro de eliminar este registro permanentemente?")) {
      this.db.delete(id).subscribe(() => {
        this.loadRegistrations();
      });
    }
  }
}
