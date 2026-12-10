import { useState, useEffect, useRef } from 'react';
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import python from 'highlight.js/lib/languages/python';
import ruby from 'highlight.js/lib/languages/ruby';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import java from 'highlight.js/lib/languages/java';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import csharp from 'highlight.js/lib/languages/csharp';
import php from 'highlight.js/lib/languages/php';
import bash from 'highlight.js/lib/languages/bash';
import yaml from 'highlight.js/lib/languages/yaml';
import toml from 'highlight.js/lib/languages/ini';
import json from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import scss from 'highlight.js/lib/languages/scss';
import markdown from 'highlight.js/lib/languages/markdown';
import sql from 'highlight.js/lib/languages/sql';
import kotlin from 'highlight.js/lib/languages/kotlin';
import swift from 'highlight.js/lib/languages/swift';
import lua from 'highlight.js/lib/languages/lua';
import 'highlight.js/styles/github-dark.min.css';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('python', python);
hljs.registerLanguage('ruby', ruby);
hljs.registerLanguage('go', go);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('java', java);
hljs.registerLanguage('c', c);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('php', php);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('toml', toml);
hljs.registerLanguage('json', json);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('scss', scss);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('kotlin', kotlin);
hljs.registerLanguage('swift', swift);
hljs.registerLanguage('lua', lua);
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Layout } from '@/components/Layout';
import { PublicLayout } from '@/components/PublicLayout';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { fmtSize, fmtDate, fileExt } from '@/lib/utils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload, faTrash, faCopy, faArrowUpRightFromSquare, faEye, faCalendar, faLink, faFolderPlus, faTag, faXmark, faAlignLeft, faHourglass, faEllipsisVertical, faQrcode } from '@fortawesome/free-solid-svg-icons';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTranslation } from 'react-i18next';
import { UserAvatar } from '@/components/UserAvatar';
import { useWebSocket } from '@/hooks/useWebSocket';
import { ShareLinkDialog } from '@/components/ShareLinkDialog';
import { AddToCollectionDialog } from '@/components/AddToCollectionDialog';
import { QrCodePopover } from '@/components/QrCodePopover';

function CodeViewer({ shortId, lang }) {
  const [code, setCode] = useState('');
  const codeRef = useRef(null);

  useEffect(() => {
    fetch(`/f/${shortId}/raw`)
      .then((r) => r.text())
      .then((text) => setCode(text));
  }, [shortId]);

  useEffect(() => {
    if (code && codeRef.current) {
      codeRef.current.removeAttribute('data-highlighted');
      hljs.highlightElement(codeRef.current);
    }
  }, [code]);

  return (
    <ScrollArea className="h-[50vh] sm:h-[70vh] w-full">
      <pre className="p-4 text-sm leading-relaxed">
        <code ref={codeRef} className={`language-${lang || 'plaintext'}`}>{code}</code>
      </pre>
    </ScrollArea>
  );
}

function FileViewer({ file }) {
  const { t } = useTranslation();
  const { displayType, shortId, mimeType } = file;
  const ext = (file.originalName.split('.').pop() || '').toLowerCase();

  const hlExts = {
    js: 'javascript', ts: 'typescript', jsx: 'javascript', tsx: 'typescript',
    py: 'python', rb: 'ruby', go: 'go', rs: 'rust', java: 'java',
    c: 'c', cpp: 'cpp', h: 'c', cs: 'csharp', php: 'php',
    sh: 'bash', bash: 'bash', zsh: 'bash',
    yml: 'yaml', yaml: 'yaml', toml: 'toml', json: 'json',
    xml: 'xml', html: 'html', css: 'css', scss: 'scss',
    md: 'markdown', sql: 'sql', kt: 'kotlin', swift: 'swift', lua: 'lua',
  };
  const lang = hlExts[ext] || 'plaintext';

  if (displayType === 'image') {
    return (
      <div className="flex items-center justify-center p-4 sm:min-h-[60vh]">
        <img
          src={`/f/${shortId}/raw`}
          alt={file.originalName}
          className="max-w-full max-h-[90vh] object-contain rounded cursor-zoom-in"
          onDoubleClick={() => window.open(`/f/${shortId}/raw`, '_blank')}
        />
      </div>
    );
  }

  if (displayType === 'video') {
    return (
      <video controls className="w-full max-h-[80vh] bg-black" preload="metadata">
        <source src={`/f/${shortId}/raw`} type={mimeType} />
      </video>
    );
  }

  if (displayType === 'audio') {
    return (
      <div className="flex items-center justify-center p-12">
        <audio controls className="w-full max-w-lg">
          <source src={`/f/${shortId}/raw`} type={mimeType} />
        </audio>
      </div>
    );
  }

  if (displayType === 'pdf') {
    return <iframe src={`/f/${shortId}/raw`} className="w-full h-[80vh] border-0" title={file.originalName} />;
  }

  if (displayType === 'code' || displayType === 'text') {
    return <CodeViewer shortId={shortId} lang={displayType === 'code' ? lang : 'plaintext'} />;
  }

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-muted-foreground">
      <FontAwesomeIcon icon={faDownload} className="h-12 w-12 opacity-20" />
      <p className="text-lg font-medium">{file.originalName}</p>
      <p className="text-sm tabular-nums">{fmtSize(file.size)}</p>
      <Button asChild>
        <a href={`/f/${shortId}/download`}><FontAwesomeIcon icon={faDownload} className="h-4 w-4" />{t('fileView.download')}</a>
      </Button>
    </div>
  );
}

function FileViewInner() {
  const { shortId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const [tags, setTags] = useState([]);
  const [tagSuggestions, setTagSuggestions] = useState([]);
  const [description, setDescription] = useState('');
  const [descDirty, setDescDirty] = useState(false);
  const [savingDesc, setSavingDesc] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [maxDownloads, setMaxDownloads] = useState('');
  const [savingLifecycle, setSavingLifecycle] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    fetch(`/api/file/${shortId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        setFile(data.file);
        setTags(data.file.tags || []);
        setDescription(data.file.description || '');
        setExpiresAt(data.file.expiresAt || null);
        setMaxDownloads(data.file.maxDownloads != null ? String(data.file.maxDownloads) : '');
      })
      .catch((code) => setError(code === 404 ? t('fileView.fileNotFound') : t('fileView.loadFailed')));
  }, [shortId]); // eslint-disable-line react-hooks/exhaustive-deps

  useWebSocket((event, data) => {
    if (event === 'file:view' && data.shortId === shortId) {
      setFile((prev) => (prev ? { ...prev, views: data.views } : prev));
    }
  });

  const canDelete = user && !!file && (user.id === file.uploader?._id || user.role === 'admin');
  const canEdit = canDelete;

  useEffect(() => {
    if (!canEdit) return;
    fetch('/api/user/predefined-tags').then((r) => r.ok ? r.json() : { tags: [] }).then((d) => setTagSuggestions(d.tags));
  }, [canEdit]);

  async function handleDelete() {
    const r = await fetch(`/api/file/${shortId}`, { method: 'DELETE' });
    if (r.ok) {
      toast({ title: t('fileView.fileDeleted') });
      navigate('/gallery');
    } else {
      toast({ title: t('fileView.deleteFailed'), variant: 'destructive' });
    }
  }

  function copyUrl() {
    const url = `${window.location.origin}/f/${shortId}`;
    navigator.clipboard.writeText(url);
    toast({ title: t('fileView.urlCopied') });
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-xl font-semibold">{error}</p>
        <Button asChild variant="outline"><Link to="/gallery">{t('fileView.backToGallery')}</Link></Button>
      </div>
    );
  }

  if (!file) {
    return <div className="flex justify-center py-24 text-muted-foreground text-sm animate-pulse">{t('fileView.loading')}</div>;
  }

  async function saveTags(newTags) {
    const r = await fetch(`/api/file/${shortId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tags: newTags }),
    });
    if (r.ok) {
      toast({ title: t('fileView.tagSaved') });
    } else {
      toast({ title: t('fileView.tagFailed'), variant: 'destructive' });
    }
  }

  function addTag(tag) {
    const trimmed = tag.trim().slice(0, 50);
    if (!trimmed || tags.includes(trimmed) || tags.length >= 20) return;
    const next = [...tags, trimmed];
    setTags(next);
    saveTags(next);
  }

  function removeTag(tag) {
    const next = tags.filter((t_) => t_ !== tag);
    setTags(next);
    saveTags(next);
  }

  async function saveLifecycle() {
    const body = { expiresAt: expiresAt || null };
    if (maxDownloads === '') {
      body.maxDownloads = null;
    } else {
      const n = parseInt(maxDownloads, 10);
      if (!Number.isInteger(n) || n < 1) {
        toast({ title: t('fileView.selfDestructInvalid'), variant: 'destructive' });
        return;
      }
      body.maxDownloads = n;
    }
    setSavingLifecycle(true);
    try {
      const r = await fetch(`/api/file/${shortId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setFile((prev) => (prev ? { ...prev, expiresAt: data.expiresAt, maxDownloads: data.maxDownloads, downloadCount: data.downloadCount } : prev));
      toast({ title: t('fileView.selfDestructSaved') });
    } catch (err) {
      toast({ title: err.message || t('fileView.selfDestructFailed'), variant: 'destructive' });
    } finally {
      setSavingLifecycle(false);
    }
  }

  async function saveDescription() {
    setSavingDesc(true);
    try {
      const r = await fetch(`/api/file/${shortId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });
      if (r.ok) {
        toast({ title: t('fileView.descSaved') });
        setDescDirty(false);
      } else {
        toast({ title: t('fileView.descFailed'), variant: 'destructive' });
      }
    } finally {
      setSavingDesc(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* Info bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="min-w-0 flex-1">
              <h1 className="font-semibold text-lg truncate" title={file.originalName}>
                {file.originalName}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-muted-foreground">
                <span className="font-mono text-xs tabular-nums">
                  {fileExt(file.originalName) && `${fileExt(file.originalName)} · `}{fmtSize(file.size)}
                </span>
                <span className="flex items-center gap-1.5 tabular-nums"><FontAwesomeIcon icon={faEye} className="h-3.5 w-3.5" />{file.views}</span>
                {file.uploader && <span className="flex items-center gap-1.5"><UserAvatar avatarUrl={file.uploader.avatarUrl} size="xs" />{file.uploader.username}</span>}
                <span className="flex items-center gap-1.5"><FontAwesomeIcon icon={faCalendar} className="h-3.5 w-3.5" />{fmtDate(file.createdAt)}</span>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap w-full sm:w-auto">
              <Button size="sm" asChild className="gap-1.5">
                <a href={`/f/${shortId}/download`}><FontAwesomeIcon icon={faDownload} className="h-3.5 w-3.5" />{t('fileView.download')}</a>
              </Button>
              <Button variant="outline" size="sm" onClick={copyUrl} className="gap-1.5">
                <FontAwesomeIcon icon={faCopy} className="h-3.5 w-3.5" />{t('fileView.copyUrl')}
              </Button>
              <QrCodePopover
                url={`${window.location.origin}/f/${shortId}/raw`}
                filename={`${file.originalName.replace(/\.[^.]+$/, '')}-qr`}
                trigger={
                  <Button variant="outline" size="sm" className="w-8 px-0" aria-label={t('qr.show')} title={t('qr.show')}>
                    <FontAwesomeIcon icon={faQrcode} className="h-3.5 w-3.5" />
                  </Button>
                }
              />
              {user && (
                <ShareLinkDialog shortId={shortId}>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <FontAwesomeIcon icon={faLink} className="h-3.5 w-3.5" />{t('fileView.shareLink')}
                  </Button>
                </ShareLinkDialog>
              )}
              {user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="w-8 px-0" aria-label={t('fileView.moreActions')} title={t('fileView.moreActions')}>
                      <FontAwesomeIcon icon={faEllipsisVertical} className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem asChild>
                      <a href={`/f/${shortId}/raw`} target="_blank" rel="noreferrer">
                        <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-4 w-4" />{t('fileView.raw')}
                      </a>
                    </DropdownMenuItem>
                    <AddToCollectionDialog shortId={shortId}>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                        <FontAwesomeIcon icon={faFolderPlus} className="h-4 w-4" />{t('fileView.addToCollection')}
                      </DropdownMenuItem>
                    </AddToCollectionDialog>
                    {canDelete && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="text-destructive focus:text-destructive">
                          <FontAwesomeIcon icon={faTrash} className="h-4 w-4" />{t('fileView.delete')}
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button variant="outline" size="sm" asChild className="gap-1.5">
                  <a href={`/f/${shortId}/raw`} target="_blank" rel="noreferrer">
                    <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-3.5 w-3.5" />{t('fileView.raw')}
                  </a>
                </Button>
              )}
              {canDelete && (
                <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t('fileView.deleteTitle')}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t('fileView.deleteDescription', { name: file.originalName })}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t('fileView.cancel')}</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        {t('fileView.confirmDelete')}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Viewer */}
      <Card className="overflow-hidden">
        <FileViewer file={file} />
      </Card>

      {/* Tags */}
      {(canEdit || tags.length > 0) && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 flex-wrap">
              <FontAwesomeIcon icon={faTag} className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                  {tag}
                  {canEdit && (
                    <button onClick={() => removeTag(tag)} className="ml-0.5 hover:text-destructive">
                      <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
                    </button>
                  )}
                </Badge>
              ))}
              {canEdit && tagSuggestions.length > 0 && (
                <Select onValueChange={addTag} value="">
                  <SelectTrigger className="h-7 w-36 text-xs">
                    <SelectValue placeholder={t('fileView.addTag')} />
                  </SelectTrigger>
                  <SelectContent>
                    {tagSuggestions.filter((s) => !tags.includes(s)).map((s) => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {canEdit && tagSuggestions.length === 0 && (
                <span className="text-xs text-muted-foreground">{t('fileView.noPredefTags')}</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Description */}
      {(canEdit || description) && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <FontAwesomeIcon icon={faAlignLeft} className="h-3.5 w-3.5 shrink-0" />
              <span className="text-sm font-medium">{t('fileView.description')}</span>
            </div>
            {canEdit ? (
              <>
                <Textarea
                  value={description}
                  onChange={(e) => { setDescription(e.target.value); setDescDirty(true); }}
                  placeholder={t('fileView.descriptionPlaceholder')}
                  maxLength={1000}
                  rows={3}
                />
                {descDirty && (
                  <Button size="sm" onClick={saveDescription} disabled={savingDesc} className="gap-1.5">
                    {savingDesc ? t('fileView.descSaving') : t('fileView.descSave')}
                  </Button>
                )}
              </>
            ) : (
              <p className="text-sm whitespace-pre-wrap wrap-break-word">{description}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Self-destruct (owner only) */}
      {canEdit && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <FontAwesomeIcon icon={faHourglass} className="h-3.5 w-3.5 shrink-0" />
              <span className="text-sm font-medium">{t('fileView.selfDestruct')}</span>
            </div>
            <p className="text-xs text-muted-foreground">{t('fileView.selfDestructHint')}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-medium">{t('fileView.selfDestructExpiry')}</label>
                <DateTimePicker defaultValue={expiresAt} onChange={setExpiresAt} />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium">{t('fileView.selfDestructMaxDownloads')}</label>
                <Input
                  type="number"
                  min="1"
                  value={maxDownloads}
                  onChange={(e) => setMaxDownloads(e.target.value)}
                  placeholder={t('fileView.selfDestructUnlimited')}
                  className="h-10"
                />
                {file.maxDownloads != null && (
                  <p className="text-xs text-muted-foreground">
                    {t('fileView.selfDestructUsed', { count: file.downloadCount || 0, max: file.maxDownloads })}
                  </p>
                )}
              </div>
            </div>
            <Button size="sm" onClick={saveLifecycle} disabled={savingLifecycle} className="gap-1.5">
              {savingLifecycle ? t('fileView.descSaving') : t('fileView.selfDestructSave')}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// FileView wraps itself in Layout + optional auth (file viewing is public, but layout needs user)
export default function FileView() {
  const { user } = useAuth();

  if (user) {
    return <Layout><FileViewInner /></Layout>;
  }
  return <PublicLayout maxWidth="max-w-5xl"><FileViewInner /></PublicLayout>;
}
