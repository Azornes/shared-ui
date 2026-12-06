import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import {
  sharedLocales,
  createSharedI18n,
  AboutSettingsSection,
  AppErrorBoundary,
  AppShell,
  AppearanceSettingsSection,
  CollapsibleCard,
  ColorPresetDropdown,
  ConfirmModal,
  CopyButton,
  DiagnosticsSettingsSection,
  DropzoneCard,
  EmptyState,
  type FlagIconProps,
  FontPickerDropdown,
  HelpTip,
  HotkeyRecorder,
  HotkeysSettingsSection,
  KeepAliveTabPanel,
  LanguageSettingsSection,
  LocaleFlagIcon,
  getLocaleFlagIcon,
  LogViewerModal,
  Modal,
  PathInput,
  PixelNumberInput,
  ProgressBar,
  QuickJumpModal,
  SearchableSelect,
  SecretInput,
  SettingsLayout,
  SettingsQuickSearch,
  SettingRow,
  SettingSection,
  SidebarFooterActions,
  Switch,
  ThemePickerDropdown,
  THEME_PRESETS,
  ToastContainer,
  TopNavigation,
  UiLanguageSelect,
} from '../index.ts';

const testI18n = createSharedI18n({
  sharedDictionaries: sharedLocales,
  fallbackLng: 'en',
});

function renderWithI18n(node: React.ReactElement): string {
  return renderToStaticMarkup(<I18nextProvider i18n={testI18n}>{node}</I18nextProvider>);
}

const DummyIcon: React.FC<{ size?: number; className?: string }> = ({ size = 14, className }) => (
  <span data-size={size} className={className}>
    *
  </span>
);

test('shared UI presentational and interactive components render cleanly via SSR static markup', () => {
  const flagProps: FlagIconProps = { size: 16, variant: 'circle' };
  const flagHtml = renderWithI18n(<LocaleFlagIcon code="pl" {...flagProps} />);
  assert.ok(flagHtml.includes('<svg'));

  const helperEl = getLocaleFlagIcon('en', 18);
  assert.ok(helperEl !== null);
  assert.ok(renderWithI18n(helperEl).includes('<svg'));

  const cardHtml = renderWithI18n(
    <CollapsibleCard title="Sample Card" isCollapsed={false} onToggleCollapse={() => {}}>
      <span>Card body</span>
    </CollapsibleCard>
  );
  assert.ok(cardHtml.includes('Sample Card'));
  assert.ok(cardHtml.includes('Card body'));

  const progressHtml = renderWithI18n(
    <ProgressBar percent={65} label="Downloading" sublabel="Model v1" />
  );
  assert.ok(progressHtml.includes('Downloading'));
  assert.ok(progressHtml.includes('Model v1'));
  assert.ok(progressHtml.includes('65.0%'));

  const toastHtml = renderWithI18n(
    <ToastContainer
      toast={{ type: 'success', message: 'Saved OK' }}
      onDismiss={() => {}}
    />
  );
  assert.ok(toastHtml.includes('Saved OK'));

  const copyHtml = renderWithI18n(<CopyButton text="hello" label="Copy" />);
  assert.ok(copyHtml.includes('Copy'));

  const helpHtml = renderWithI18n(<HelpTip text="Helpful hint" />);
  assert.ok(helpHtml.includes('Helpful hint'));

  const dropzoneHtml = renderWithI18n(
    <DropzoneCard
      title="Drop plugin"
      description="Drag ZIP here"
      onFilesDrop={() => {}}
    />
  );
  assert.ok(dropzoneHtml.includes('Drop plugin'));

  const colorHtml = renderWithI18n(
    <ColorPresetDropdown
      value="#3b82f6"
      presets={[{ label: 'Blue', value: '#3b82f6' }]}
      onChange={() => {}}
    />
  );
  assert.ok(colorHtml.includes('Blue'));
  assert.ok(colorHtml.includes('type="color"'));

  const firstPreset = THEME_PRESETS[0];
  const themeHtml = renderWithI18n(
    <ThemePickerDropdown
      currentPresetId={firstPreset.id}
      onSelectPreset={() => {}}
      currentMode="dark"
    />
  );
  assert.ok(themeHtml.includes(firstPreset.name.split(' (')[0]));

  const fontHtml = renderWithI18n(
    <FontPickerDropdown
      value="system"
      systemFonts={['Inter', 'Roboto']}
      onChange={() => {}}
    />
  );
  assert.ok(fontHtml.includes('System'));

  const pathHtml = renderWithI18n(
    <PathInput value="/tmp/models" onChange={() => {}} placeholder="Select path" />
  );
  assert.ok(pathHtml.includes('/tmp/models'));
  assert.ok(pathHtml.includes('value="/tmp/models"'));

  const pixelHtml = renderWithI18n(
    <PixelNumberInput value={16} min={10} max={32} defaultValue={14} onChange={() => {}} />
  );
  assert.ok(pixelHtml.includes('16'));

  const hotkeyHtml = renderWithI18n(
    <HotkeyRecorder value="Control+Alt+Q" defaultValue="Control+Alt+Q" onChange={() => {}} />
  );
  assert.ok(hotkeyHtml.includes('Ctrl') || hotkeyHtml.includes('Control'));
  assert.ok(hotkeyHtml.includes('w-[16.5rem]'));

  const customWidthHotkeyHtml = renderWithI18n(
    <HotkeyRecorder value="Alt+D" widthClassName="w-[18rem]" onChange={() => {}} />
  );
  assert.ok(customWidthHotkeyHtml.includes('w-[18rem]'));

  const selectHtml = renderWithI18n(
    <SearchableSelect
      value="en"
      options={[
        { value: 'en', label: 'English' },
        { value: 'pl', label: 'Polish' },
      ]}
      onChange={() => {}}
    />
  );
  assert.ok(selectHtml.includes('English'));

  const boundaryHtml = renderWithI18n(
    <AppErrorBoundary appTitle="DemoApp">
      <div>Inside Boundary</div>
    </AppErrorBoundary>
  );
  assert.ok(boundaryHtml.includes('Inside Boundary'));

  const closedModalHtml = renderWithI18n(
    <Modal isOpen={false} onClose={() => {}} title="Hidden">
      <div>Hidden Body</div>
    </Modal>
  );
  assert.equal(closedModalHtml, '');

  const openModalHtml = renderWithI18n(
    <Modal isOpen={true} onClose={() => {}} title="Open Modal">
      <div>Visible Body</div>
    </Modal>
  );
  assert.ok(openModalHtml.includes('role="dialog"'));
  assert.ok(openModalHtml.includes('aria-modal="true"'));
  assert.ok(openModalHtml.includes('Open Modal'));
  assert.ok(openModalHtml.includes('Visible Body'));

  const logViewerHtml = renderWithI18n(
    <LogViewerModal
      isOpen={true}
      onClose={() => {}}
      appVersion="1.2.3"
      diagnostics={{ app_version: '1.2.3', os: 'linux', arch: 'x64', log_dir: '/tmp/logs' }}
    />
  );
  assert.ok(logViewerHtml.includes('v1.2.3'));
  assert.ok(logViewerHtml.includes('/tmp/logs'));

  const topNavHtml = renderWithI18n(
    <TopNavigation
      brandTitle="DemoApp"
      onBrandClick={() => {}}
      breadcrumbs={[{ label: 'Settings', onClick: () => {} }, { label: 'Home' }]}
      activateBreadcrumbsOnPointerDown={true}
      canGoBack={false}
      canGoForward={false}
      onGoBack={() => {}}
      onGoForward={() => {}}
      onJumpToHistoryIndex={() => {}}
      backEntries={[]}
      forwardEntries={[]}
    />
  );
  assert.ok(topNavHtml.includes('DemoApp'));
  assert.ok(topNavHtml.includes('Settings'));
  assert.ok(topNavHtml.includes('Home'));

  const settingsHtml = renderWithI18n(
    <SettingsLayout
      title="Settings"
      navGroups={[
        {
          group: 'GENERAL',
          items: [{ id: 'general', label: 'General', icon: DummyIcon }],
        },
      ]}
      activeTab="general"
      onSelectTab={() => {}}
      onPrefetchTab={() => {}}
      activateOnPointerDown={true}
      contentHeaderSlot={
        <SettingsQuickSearch
          items={[
            {
              id: 'general-lang',
              targetId: 'general',
              title: 'Language',
              description: 'Display language',
            },
          ]}
          onSelect={() => {}}
        />
      }
    >
      <KeepAliveTabPanel mounted={true} active={true} useSuspense={false}>
        <SettingSection title="Basics">
          <SettingRow label="Option" control={<span>On</span>} />
        </SettingSection>
      </KeepAliveTabPanel>
      <KeepAliveTabPanel mounted={true} active={false} useSuspense={false}>
        <div>Hidden Tab Body</div>
      </KeepAliveTabPanel>
      <KeepAliveTabPanel mounted={false} active={false} useSuspense={false}>
        <div>Unmounted Tab Body</div>
      </KeepAliveTabPanel>
    </SettingsLayout>
  );
  assert.ok(settingsHtml.includes('Settings'));
  assert.ok(settingsHtml.includes('Basics'));
  assert.ok(settingsHtml.includes('settings-quick-search-input'));
  assert.ok(settingsHtml.includes('Ctrl+K'));
  assert.ok(settingsHtml.includes('Hidden Tab Body'));
  assert.ok(!settingsHtml.includes('Unmounted Tab Body'));

  const shellHtml = renderWithI18n(
    <AppShell
      theme="dark"
      brandLogo={<span>Logo</span>}
      brandTitle="Studio"
      brandSubtitle="Workspace"
      defaultSidebarWidth={232}
      navItems={[{ id: 'home', label: 'Home', icon: <DummyIcon />, badge: '1/2', onPrefetch: () => {} }]}
      activeNavId="home"
      onPrefetchNav={() => {}}
      activateOnPointerDown={true}
    >
      <div>Shell Content</div>
    </AppShell>
  );
  assert.ok(shellHtml.includes('--sidebar-width:232px'));
  assert.ok(shellHtml.includes('Studio'));
  assert.ok(shellHtml.includes('Shell Content'));

  const quickJumpHtml = renderWithI18n(
    <QuickJumpModal
      isOpen={true}
      onClose={() => {}}
      items={[
        { id: 'cmd-1', title: 'Open Settings', subtitle: 'Preferences', badge: 'View' },
      ]}
      onSelect={() => {}}
    />
  );
  assert.ok(quickJumpHtml.includes('Open Settings'));
  assert.ok(quickJumpHtml.includes('Preferences'));

  const uiLangHtml = renderWithI18n(<UiLanguageSelect value="pl" onChange={() => {}} />);
  assert.ok(uiLangHtml.includes('Polski (Polish)'));
  assert.ok(uiLangHtml.includes('PL'));
  assert.ok(uiLangHtml.includes('<svg'));

  const langSectionHtml = renderWithI18n(
    <LanguageSettingsSection value="ar" onChange={() => {}} />
  );
  assert.ok(langSectionHtml.includes('العربية (Arabic)'));
  assert.ok(langSectionHtml.includes('ar-SA'));
  assert.ok(langSectionHtml.includes('RTL'));

  const appearanceUnifiedHtml = renderWithI18n(
    <AppearanceSettingsSection
      ui={{
        theme: 'dark',
        scaling: '100%',
        theme_preset: 'coral',
        ui_font_size: 15,
        code_font_size: 13,
      }}
      onChange={() => {}}
      applyToDom={false}
      defaultAdvancedOpen={true}
      extraAdvancedCards={<div>Custom Audio Card</div>}
    />
  );
  assert.ok(appearanceUnifiedHtml.includes('Wygląd'));
  assert.ok(appearanceUnifiedHtml.includes('Rozmiar czcionki interfejsu użytkownika'));
  assert.ok(appearanceUnifiedHtml.includes('Przezroczysty panel boczny'));
  assert.ok(appearanceUnifiedHtml.includes('Kontrast'));
  assert.ok(appearanceUnifiedHtml.includes('Skróty w stopce panelu bocznego'));
  assert.ok(appearanceUnifiedHtml.includes('Przełącznik języka aplikacji'));
  assert.ok(appearanceUnifiedHtml.includes('Przełącznik trybu jasny / ciemny'));
  assert.ok(appearanceUnifiedHtml.includes('Przycisk Dziennika zdarzeń (Logi)'));
  assert.ok(appearanceUnifiedHtml.includes('Przywróć ustawienia domyślne'));
  assert.ok(appearanceUnifiedHtml.includes('Custom Audio Card'));

  const appearanceSeparateHtml = renderWithI18n(
    <AppearanceSettingsSection
      ui={{
        theme: 'system',
        scaling: '100%',
        separate_light_dark: true,
        light_theme_preset: 'coral',
        dark_theme_preset: 'catppuccin',
      }}
      onChange={() => {}}
      applyToDom={false}
    />
  );
  assert.ok(appearanceSeparateHtml.includes('Motyw jasny'));
  assert.ok(appearanceSeparateHtml.includes('Motyw ciemny'));

  const footerAllVisibleHtml = renderWithI18n(
    <SidebarFooterActions
      theme="dark"
      onToggleTheme={() => {}}
      onOpenLogs={() => {}}
      errorCount={3}
      onOpenSettings={() => {}}
      onPrefetchSettings={() => {}}
      activateSettingsOnPointerDown={true}
      isSettingsActive={true}
    />
  );
  assert.ok(footerAllVisibleHtml.includes('Polski'));
  assert.ok(footerAllVisibleHtml.includes('Tryb jasny'));
  assert.ok(footerAllVisibleHtml.includes('Dziennik'));
  assert.ok(footerAllVisibleHtml.includes('>3<'));
  assert.ok(footerAllVisibleHtml.includes('Ustawienia'));

  const footerHiddenShortcutsHtml = renderWithI18n(
    <SidebarFooterActions
      theme="dark"
      ui={{
        sidebar_show_language: false,
        sidebar_show_theme_toggle: false,
        sidebar_show_logs: false,
      }}
      onToggleTheme={() => {}}
      onOpenLogs={() => {}}
      onOpenSettings={() => {}}
    />
  );
  assert.ok(!footerHiddenShortcutsHtml.includes('Polski'));
  assert.ok(!footerHiddenShortcutsHtml.includes('Tryb jasny'));
  assert.ok(!footerHiddenShortcutsHtml.includes('Dziennik'));
  assert.ok(footerHiddenShortcutsHtml.includes('Ustawienia'));

  const diagnosticsFullHtml = renderWithI18n(
    <DiagnosticsSettingsSection
      onOpenLogViewer={() => {}}
      onOpenLogsFolder={() => {}}
      onResetToDefaults={() => {}}
      logsTooltipText="Podpowiedź diagnostyczna"
      appName="StudioApp"
      environmentLabel="StudioApp (Tauri 2 + Rust)"
      extraLogRows={<SettingRow label="Własny wiersz logów" control={<span>OK</span>} />}
      extraMaintenanceRows={<SettingRow label="Własny wiersz konserwacji" control={<span>v1</span>} />}
      extraSections={<SettingSection title="Dodatkowa sekcja" ><SettingRow label="Test" control={<span>1</span>} /></SettingSection>}
    />
  );
  assert.ok(diagnosticsFullHtml.includes('Diagnostyka i Logi'));
  assert.ok(diagnosticsFullHtml.includes('Otwórz Log Viewer'));
  assert.ok(diagnosticsFullHtml.includes('Otwórz Folder'));
  assert.ok(diagnosticsFullHtml.includes('Kopiuj raport'));
  assert.ok(diagnosticsFullHtml.includes('Przywróć domyślne'));
  assert.ok(diagnosticsFullHtml.includes('StudioApp (Tauri 2 + Rust)'));
  assert.ok(diagnosticsFullHtml.includes('Podpowiedź diagnostyczna'));
  assert.ok(diagnosticsFullHtml.includes('Własny wiersz logów'));
  assert.ok(diagnosticsFullHtml.includes('Własny wiersz konserwacji'));
  assert.ok(diagnosticsFullHtml.includes('Dodatkowa sekcja'));

  const diagnosticsMinimalHtml = renderWithI18n(<DiagnosticsSettingsSection />);
  assert.ok(diagnosticsMinimalHtml.includes('Diagnostyka i Logi'));
  assert.ok(!diagnosticsMinimalHtml.includes('Otwórz Log Viewer'));
  assert.ok(!diagnosticsMinimalHtml.includes('Przywróć domyślne'));

  const confirmHtml = renderWithI18n(
    <ConfirmModal
      isOpen={true}
      onClose={() => {}}
      onConfirm={() => {}}
      title="Usuń element?"
      description="Operacji nie można cofnąć."
      variant="danger"
      confirmLabel="Usuń teraz"
    />
  );
  assert.ok(confirmHtml.includes('role="dialog"'));
  assert.ok(confirmHtml.includes('Usuń element?'));
  assert.ok(confirmHtml.includes('Usuń teraz'));
  assert.ok(confirmHtml.includes('Anuluj'));

  const switchHtml = renderWithI18n(
    <Switch checked={true} onChange={() => {}} label="Tryb automatyczny" description="Włącz auto" />
  );
  assert.ok(switchHtml.includes('role="switch"'));
  assert.ok(switchHtml.includes('aria-checked="true"'));
  assert.ok(switchHtml.includes('Tryb automatyczny'));

  const emptyHtml = renderWithI18n(
    <EmptyState
      icon={<DummyIcon />}
      title="Brak wyników"
      description="Spróbuj innej frazy"
      action={<button type="button">Resetuj</button>}
    />
  );
  assert.ok(emptyHtml.includes('Brak wyników'));
  assert.ok(emptyHtml.includes('Spróbuj innej frazy'));
  assert.ok(emptyHtml.includes('Resetuj'));

  const secretHtml = renderWithI18n(
    <SecretInput
      value="sk-demo-123"
      onChange={() => {}}
      showStatus={true}
      onTest={() => {}}
    />
  );
  assert.ok(secretHtml.includes('type="password"'));
  assert.ok(secretHtml.includes('Skonfigurowano'));
  assert.ok(secretHtml.includes('Testuj'));

  const hotkeysCollisionHtml = renderWithI18n(
    <HotkeysSettingsSection
      bindings={[
        {
          id: 'ocr',
          label: 'Zrzut OCR',
          value: 'Control+Alt+Q',
          defaultValue: 'Control+Alt+Q',
          onChange: () => {},
        },
        {
          id: 'sel',
          label: 'Zaznaczenie',
          value: 'Control+Alt+Q',
          defaultValue: 'Control+Alt+T',
          onChange: () => {},
        },
      ]}
    />
  );
  assert.ok(hotkeysCollisionHtml.includes('Skróty klawiszowe'));
  assert.ok(hotkeysCollisionHtml.includes('Wykryto zduplikowane skróty'));
  assert.ok(hotkeysCollisionHtml.includes('Konflikt ze skrótem: Zaznaczenie'));
  assert.ok(hotkeysCollisionHtml.includes('Przywróć wszystkie domyślne skróty'));

  const aboutHtml = renderWithI18n(
    <AboutSettingsSection
      appName="Demo Desktop"
      appVersion="3.1.0"
      author="Azornes"
      license="MIT"
      enableResourceVersionCheck={true}
      autoCheckOnMount={false}
      links={[
        {
          label: 'Demo App',
          href: 'https://github.com/example/demo-app',
          version: '3.1.0',
          license: 'MIT',
          isPrimaryApp: true,
        },
        {
          label: 'shared-ui',
          href: 'https://github.com/Azornes/shared-ui',
          version: '1.8.1',
          license: 'MIT',
        },
        {
          label: 'Issues',
          href: 'https://github.com/example/demo-app/issues',
        },
      ]}
    />
  );
  assert.ok(aboutHtml.includes('Demo Desktop'));
  assert.ok(aboutHtml.includes('v3.1.0'));
  assert.ok(aboutHtml.includes('v1.8.1'));
  assert.ok(aboutHtml.includes('Sprawdź aktualizacje'));
  assert.ok(aboutHtml.includes('about-check-updates-btn'));
  assert.ok(aboutHtml.includes('about-check-single-btn'));
  assert.ok(aboutHtml.includes('Azornes'));
  assert.ok(aboutHtml.includes('MIT'));
  assert.ok(aboutHtml.includes('shared-ui'));

  const aboutDefaultHtml = renderWithI18n(
    <AboutSettingsSection
      appName="Legacy App"
      appVersion="1.0.0"
      links={[
        {
          label: 'Repo',
          href: 'https://github.com/example/demo-app',
          version: '1.0.0',
        },
      ]}
    />
  );
  assert.ok(aboutDefaultHtml.includes('Legacy App'));
  assert.ok(!aboutDefaultHtml.includes('about-check-updates-btn'));
  assert.ok(!aboutDefaultHtml.includes('about-check-single-btn'));
});
