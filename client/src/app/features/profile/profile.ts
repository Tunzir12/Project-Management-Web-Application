import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProfileApi } from '../../services/profile-api';
import { UserProfile } from '../../models/profile.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile.html',
})

export class Profile implements OnInit {
  private profileApi = inject(ProfileApi);
  private cdr = inject(ChangeDetectorRef);

  loading = true;
  saving = false;
  error: string | null = null;
  success: string | null = null;

  profile: UserProfile | null = null;

  // edit state per field
  editingName = false;
  editingDisplayName = false;
  editingAvatarUrl = false;
  editingTimeZone = false;
  editingEmail = false;

  // local editable copies
  nameDraft = '';
  displayNameDraft = '';
  avatarUrlDraft = '';
  timeZoneDraft = 'Europe/Stockholm';
  emailDraft = '';

  readonly timeZones = [
    'Europe/Stockholm',
    'Europe/Berlin',
    'Europe/London',
    'America/New_York',
    'Asia/Dhaka',
  ];

  ngOnInit(): void {
    this.loadProfile();
  }

  private loadProfile(): void {
    this.loading = true;
    this.error = null;
    this.success = null;

    this.profileApi.loadProfile().subscribe({
      next: (profile) => {
        console.log('Profile received:', profile);
        this.profile = profile;
        this.resetDraftsFromProfile();
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Profile load error:', err);
        this.error = 'Could not load profile. Please try again.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private resetDraftsFromProfile(): void {
    if (!this.profile) return;
    this.nameDraft = this.profile.name;
    this.displayNameDraft = this.profile.displayName;
    this.avatarUrlDraft = this.profile.avatarUrl ?? '';
    this.timeZoneDraft = this.profile.timeZone || 'Europe/Stockholm';
  }

  // Name
  onEditName(): void {
    this.error = null;
    this.success = null;
    this.editingName = true;
  }

  onCancelName(): void {
    if (!this.profile) return;
    this.nameDraft = this.profile.name;
    this.editingName = false;
  }

  onSaveName(): void {
    if (!this.profile) return;
    const value = this.nameDraft.trim();
    if (!value || value.length < 2) {
      this.error = 'Name must be at least 2 characters.';
      return;
    }
    this.savePatch({ name: value }, () => {
      this.editingName = false;
    });
  }

  // Display name
  onEditDisplayName(): void {
    this.error = null;
    this.success = null;
    this.editingDisplayName = true;
  }

  onCancelDisplayName(): void {
    if (!this.profile) return;
    this.displayNameDraft = this.profile.displayName;
    this.editingDisplayName = false;
  }

  onSaveDisplayName(): void {
    if (!this.profile) return;
    const value = this.displayNameDraft.trim();
    if (!value || value.length < 2) {
      this.error = 'Display name must be at least 2 characters.';
      return;
    }
    this.savePatch({ displayName: value }, () => {
      this.editingDisplayName = false;
    });
  }

  // Avatar URL
  onEditAvatarUrl(): void {
    this.error = null;
    this.success = null;
    this.editingAvatarUrl = true;
  }

  onCancelAvatarUrl(): void {
    if (!this.profile) return;
    this.avatarUrlDraft = this.profile.avatarUrl ?? '';
    this.editingAvatarUrl = false;
  }

  onSaveAvatarUrl(): void {
    if (!this.profile) return;
    const value = this.avatarUrlDraft.trim();
    const payload = { avatarUrl: value === '' ? null : value };
    this.savePatch(payload, () => {
      this.editingAvatarUrl = false;
    });
  }

  // Time zone
  onEditTimeZone(): void {
    this.error = null;
    this.success = null;
    this.editingTimeZone = true;
  }

  onCancelTimeZone(): void {
    if (!this.profile) return;
    this.timeZoneDraft = this.profile.timeZone || 'Europe/Stockholm';
    this.editingTimeZone = false;
  }

  onSaveTimeZone(): void {
    if (!this.profile) return;
    if (!this.timeZoneDraft) {
      this.error = 'Please select a time zone.';
      return;
    }
    this.savePatch({ timeZone: this.timeZoneDraft }, () => {
      this.editingTimeZone = false;
    });
  }

  // Single save entry point
  private savePatch(patch: Partial<UserProfile>, onDone: () => void): void {
    this.saving = true;
    this.error = null;
    this.success = null;

    this.profileApi.updateProfile(patch).subscribe({
      next: (updated) => {
        this.profile = updated;
        this.resetDraftsFromProfile();
        this.saving = false;
        this.success = 'Profile updated successfully.';
        onDone();
        this.cdr.detectChanges();
      },
      error: () => {
        this.saving = false;
        this.error = 'Could not save changes. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  // Placeholder handlers for email/password managed by Auth0
  onEditEmail(): void {
    this.error = null;
    this.success = null;
    if (!this.profile) return;
    this.emailDraft = this.profile.email;
    this.editingEmail = true;
  }

  onCancelEmail(): void {
    if (!this.profile) return;
    this.emailDraft = this.profile.email;
    this.editingEmail = false;
  }

  onSaveEmail(): void {
    if (!this.profile) return;
    const value = this.emailDraft.trim();
    if (!value) {
      this.error = 'Please provide a valid email address.';
      return;
    }

    this.saving = true;
    this.error = null;
    this.success = null;

    this.profileApi.updateEmail(value).subscribe({
      next: (updated) => {
        this.profile = updated;
        this.resetDraftsFromProfile();
        this.saving = false;
        this.success = 'Email updated successfully.';
        this.editingEmail = false;
        console.log('Email updated successfully:', updated.email);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Update email error:', err);
        this.saving = false;
        this.error = 'Could not update email. Please try again.';
        this.cdr.detectChanges();
      },
    });
  }

  onChangePasswordAuth0(): void {
    this.saving = true;
    this.error = null;
    this.success = null;

    this.profileApi.changePassword().subscribe({
      next: (res) => {
        this.saving = false;
        this.success = 'Password reset email sent. Check your inbox.';
        console.log('Password reset ticket:', res.ticket);
        // Redirect to Auth0 password change page
        window.open(res.ticket, '_blank');
        this.cdr.detectChanges();
      },
      error: () => {
        this.saving = false;
        this.error = 'Could not send password reset email. Please try again.';
        this.cdr.detectChanges();
      }
    });
  }
}