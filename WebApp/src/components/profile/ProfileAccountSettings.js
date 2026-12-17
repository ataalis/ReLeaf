import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { FiLock, FiTrash2 } from 'react-icons/fi';
import { authService, userService } from '../../services/api';
import ConfirmDialog from '../ui/ConfirmDialog';

const errorMessage = (err, fallback) => {
  const data = err.response?.data;
  return (typeof data === 'string' ? data : data?.message) || fallback;
};

// Şifre değiştirme ve hesabı silme. Yalnızca kişinin kendi profilinde görünür.
const ProfileAccountSettings = ({ userId }) => {
  const navigate = useNavigate();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword.length < 8) {
      toast.error('Yeni şifre en az 8 karakter olmalı.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error('Yeni şifreler birbiriyle aynı değil.');
      return;
    }
    setSaving(true);
    try {
      await userService.changePassword(userId, passwords);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Şifren değiştirildi.');
    } catch (err) {
      toast.error(errorMessage(err, 'Şifre değiştirilirken bir hata oluştu.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    try {
      await userService.deleteAccount(userId);
      authService.logout();
      toast.success('Hesabın silindi.');
      navigate('/');
    } catch (err) {
      toast.error(errorMessage(err, 'Hesap silinirken bir hata oluştu.'));
    }
  };

  return (
    <div className="space-y-8 max-w-md">
      <section>
        <h3 className="text-title-sm text-ink flex items-center gap-2 mb-3">
          <FiLock size={18} aria-hidden="true" /> Şifre değiştir
        </h3>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          {[
            { name: 'currentPassword', label: 'Mevcut şifre', autoComplete: 'current-password' },
            { name: 'newPassword', label: 'Yeni şifre', autoComplete: 'new-password' },
            { name: 'confirmPassword', label: 'Yeni şifre (tekrar)', autoComplete: 'new-password' },
          ].map(({ name, label, autoComplete }) => (
            <div key={name}>
              <label htmlFor={name} className="field-label">{label}</label>
              <input
                type="password"
                id={name}
                name={name}
                value={passwords[name]}
                onChange={handleChange}
                autoComplete={autoComplete}
                className="input"
                required
              />
            </div>
          ))}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Kaydediliyor…' : 'Şifreyi değiştir'}
          </button>
        </form>
      </section>

      <section className="border-t border-line pt-6">
        <h3 className="text-title-sm text-ink flex items-center gap-2 mb-2">
          <FiTrash2 size={18} aria-hidden="true" /> Hesabı sil
        </h3>
        <p className="text-body-sm text-ink-muted mb-3">
          Hesabın kalıcı olarak silinir. Bu işlem geri alınamaz.
        </p>
        <button type="button" className="btn btn-danger-ghost" onClick={() => setConfirmDelete(true)}>
          Hesabımı sil
        </button>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title="Hesabın silinsin mi?"
        message="Hesabın ve profil bilgilerin kalıcı olarak silinir. Bu işlem geri alınamaz."
        confirmLabel="Evet, sil"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};

export default ProfileAccountSettings;
