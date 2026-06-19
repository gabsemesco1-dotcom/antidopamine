import { useState, FormEvent } from 'react';
import { Plus, Globe, Smartphone, Trash2, Search, SlidersHorizontal, Lock, ShieldAlert, Sparkles, Check, X } from 'lucide-react';
import { BlockedItem, FocusSession } from '../types';

interface BlockerTabProps {
  blockedItems: BlockedItem[];
  session: FocusSession;
  onUpdateBlockedItems: (items: BlockedItem[]) => void;
}

export default function BlockerTab({ blockedItems, session, onUpdateBlockedItems }: BlockerTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [newItemType, setNewItemType] = useState<'app' | 'website'>('website');
  const [newCategory, setNewCategory] = useState('Entertainment');
  const [presetName, setPresetName] = useState('Custom');

  // Available categories
  const categories = ['Social Media', 'Video Streaming', 'Games', 'Entertainment', 'News', 'Shopping'];

  const handleToggleItemStatus = (itemId: string) => {
    if (session.isActive) {
      alert('🚫 Lock Active: Distraction configurations cannot be modified during active focus sessions!');
      return;
    }

    const updated = blockedItems.map((item) => {
      if (item.id === itemId) {
        return { ...item, isBlocked: !item.isBlocked };
      }
      return item;
    });
    onUpdateBlockedItems(updated);
    setPresetName('Custom');
  };

  const handleAddNewItem = (e: FormEvent) => {
    e.preventDefault();
    if (session.isActive) {
      alert('🚫 Lock Active: New block domains cannot be enrolled during active focus sessions.');
      return;
    }

    if (!newDomain.trim()) return;

    // Small cleanups
    let domainStr = newDomain.trim().toLowerCase();
    domainStr = domainStr.replace(/^(https?:\/\/)?(www\.)?/, '');

    // Duplicate check
    if (blockedItems.some((item) => item.name === domainStr)) {
      alert('This destination is already listed in blockers.');
      return;
    }

    const newItem: BlockedItem = {
      id: Math.random().toString(36).substring(2, 9),
      name: domainStr,
      type: newItemType,
      isBlocked: true,
      category: newCategory,
    };

    onUpdateBlockedItems([newItem, ...blockedItems]);
    setNewDomain('');
    alert(`Success: Blocking rules added for ${domainStr}`);
  };

  const handleDeleteItem = (itemId: string) => {
    if (session.isActive) {
      alert('🚫 Lock Active: Block rules cannot be removed during focus sessions.');
      return;
    }

    const updated = blockedItems.filter((item) => item.id !== itemId);
    onUpdateBlockedItems(updated);
  };

  const applyRestrictionPreset = (preset: 'Strict' | 'Standard' | 'Relaxed') => {
    if (session.isActive) {
      alert('🚫 Lock Active: Rules preset locked during active focus session!');
      return;
    }

    let updated: BlockedItem[] = [];
    if (preset === 'Strict') {
      // Mark everything as BLOCKED
      updated = blockedItems.map((it) => ({ ...it, isBlocked: true }));
      setPresetName('Maximum Restriction');
    } else if (preset === 'Standard') {
      // Mark Social Media & Streaming as blocked, others unblocked
      updated = blockedItems.map((it) => ({
        ...it,
        isBlocked: ['Social Media', 'Video Streaming', 'Games'].includes(it.category),
      }));
      setPresetName('Academic Guard');
    } else {
      // Unblock everything
      updated = blockedItems.map((it) => ({ ...it, isBlocked: false }));
      setPresetName('Minimal Interception');
    }

    onUpdateBlockedItems(updated);
  };

  const filteredItems = blockedItems.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-xl mx-auto pb-10" id="blocker-tab-container">
      {/* 1. Header description */}
      <section className="bg-white border-2 border-primary p-5" id="blocker-header-intro">
        <div className="flex items-center gap-2 text-primary font-bold mb-2">
          <SlidersHorizontal size={20} className="stroke-[2.5]" />
          <h2 className="text-sm font-mono uppercase tracking-wider">Intercept Configurations</h2>
        </div>
        <p className="text-xs text-on-surface-variant leading-relaxed">
          Configure digital filters below. Enabling any distraction block strictly reroutes DNS and freezes app activations while your focus clock is ticking.
        </p>

        {session.isActive && (
          <div className="mt-4 p-3 bg-red-50 border border-red-300 text-red-800 text-xs font-medium flex items-center gap-2 animate-pulse-slow">
            <Lock size={16} fill="currentColor" />
            <span>Lock Active: You cannot unlock apps or register adjustments until your current timer achieves completion.</span>
          </div>
        )}
      </section>

      {/* 2. Block Presets Button Row */}
      <section className="bg-white border border-outline-variant p-5 space-y-3" id="blocker-presets">
        <span className="text-[10px] font-extrabold uppercase font-mono tracking-wider text-outline block text-left">
          Distraction Filtering Preset
        </span>
        <div className="grid grid-cols-3 gap-2">
          {(['Strict', 'Standard', 'Relaxed'] as const).map((pr) => (
            <button
              key={pr}
              disabled={session.isActive}
              onClick={() => applyRestrictionPreset(pr)}
              className="py-2.5 text-[10px] font-extrabold font-mono uppercase tracking-widest border cursor-pointer hover:bg-surface-container select-none text-primary disabled:opacity-40"
              title={`Apply ${pr} distraction presets`}
            >
              {pr === 'Strict' && 'MAX LOCKOUT'}
              {pr === 'Standard' && 'STANDARD GUARD'}
              {pr === 'Relaxed' && 'ZEN UNFILTERED'}
            </button>
          ))}
        </div>
        <div className="flex justify-between items-center text-[11px] font-mono mt-2 pt-1 border-t border-dashed border-outline-variant">
          <span className="text-on-surface-variant font-semibold">Active Configuration Preset:</span>
          <span className="text-primary font-bold uppercase underline decoration-2">{presetName}</span>
        </div>
      </section>

      {/* 3. Enroll Custom Block Entity Form */}
      <section className="bg-white border text-left border-outline-variant p-5 space-y-4" id="blocker-enroll-component">
        <span className="text-[10px] font-extrabold uppercase font-mono tracking-widest text-outline block">
          Enroll Block Rule
        </span>
        <form onSubmit={handleAddNewItem} className="space-y-3">
          <div className="flex border border-primary p-1 bg-white">
            <span className="p-2 text-primary">
              {newItemType === 'website' ? <Globe size={18} /> : <Smartphone size={18} />}
            </span>
            <input
              type="text"
              placeholder="e.g. facebook.com, clashofclans, discord"
              className="w-full text-sm font-bold p-1 bg-transparent text-primary outline-hidden"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              disabled={session.isActive}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[10px] font-bold text-outline uppercase font-mono mb-1">
                Type
              </label>
              <select
                className="w-full p-2 border border-outline bg-white font-mono font-bold text-primary text-xs"
                value={newItemType}
                onChange={(e) => setNewItemType(e.target.value as 'app' | 'website')}
                disabled={session.isActive}
              >
                <option value="website">Website Domain</option>
                <option value="app">Mobile App Package</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-outline uppercase font-mono mb-1">
                Category
              </label>
              <select
                className="w-full p-2 border border-outline bg-white font-mono font-bold text-primary text-xs"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                disabled={session.isActive}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={session.isActive}
            className="w-full bg-primary hover:bg-neutral-800 text-white font-bold uppercase text-[10px] tracking-widest py-3 cursor-pointer outline-hidden disabled:opacity-40"
          >
            ENROLL DISTRACTION FILTER
          </button>
        </form>
      </section>

      {/* 4. Filter list with Quick Search bar */}
      <section className="bg-white border border-outline-variant p-5" id="blocker-search-list-section">
        <div className="flex items-center gap-2 border border-outline-variant p-1 mb-4">
          <span className="p-1 px-2 text-outline">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search filtered apps or links..."
            className="w-full text-xs font-mono font-bold text-primary p-1 bg-transparent outline-hidden"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          {filteredItems.length > 0 ? (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className={`flex justify-between items-center p-3 border transition-all ${
                  item.isBlocked
                    ? 'border-red-300 bg-red-50/40 hover:border-red-400'
                    : 'border-outline-variant bg-white hover:border-primary'
                }`}
                id={`block-item-row-${item.id}`}
              >
                <div 
                  onClick={() => handleToggleItemStatus(item.id)}
                  className="flex items-center gap-3 flex-grow cursor-pointer select-none"
                  title="Click to toggle block status"
                >
                  <span className={item.isBlocked ? 'text-red-600' : 'text-outline-variant'}>
                    {item.type === 'website' ? <Globe size={16} /> : <Smartphone size={16} />}
                  </span>
                  <div className="text-left">
                    <p className="text-sm font-extrabold text-primary font-mono">{item.name}</p>
                    <span className="text-[9px] font-bold text-outline uppercase font-mono tracking-wider bg-surface-container px-1 py-0.5 border border-outline-variant">
                      {item.category}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                     onClick={() => handleToggleItemStatus(item.id)}
                    className={`text-[9px] font-extrabold font-mono uppercase px-2.5 py-1.5 border cursor-pointer select-none ${
                      item.isBlocked
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-white border-outline text-primary hover:bg-zinc-100'
                    }`}
                  >
                    {item.isBlocked ? 'Blocked' : 'Unfiltered'}
                  </button>

                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    disabled={session.isActive}
                    className="p-2 border border-transparent hover:border-red-300 text-outline-variant hover:text-red-600 cursor-pointer hover:bg-red-50 disabled:opacity-30"
                    title="Delete block rule"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-xs font-mono text-outline border border-dashed border-outline-variant">
              No digital filters matching "{searchQuery}"
            </div>
          )}
        </div>
      </section>

      {/* 5. INTERACTIVE LIVE BLOCKER SIMULATOR (Task 5) */}
      <section className="bg-white border text-left border-outline-variant p-5 space-y-4" id="blocker-simulation-box">
        <div>
          <span className="text-[10px] font-extrabold uppercase font-mono tracking-widest text-[#255ea7] block mb-1">
            SHIELD SIMULATOR
          </span>
          <h3 className="text-sm font-extrabold text-primary uppercase font-mono tracking-tight">
            Test Your Focus Shield
          </h3>
          <p className="text-[11px] text-on-surface-variant leading-relaxed mt-1">
            Test your blocked apps and websites before starting a focus session. Select a blocked destination below to see how AntiDopamine will protect your focus.
          </p>
        </div>

        <div className="p-3 bg-surface-container border border-outline-variant rounded-none space-y-3">
          <label className="block text-[10px] font-bold text-outline uppercase font-mono">
            Blocked App or Website
          </label>
          <div className="flex gap-2">
            <select
              id="simulator-item-select"
              className="flex-grow p-2 border border-outline bg-white font-mono font-bold text-primary text-xs"
              value={newDomain ? 'custom' : blockedItems[0]?.name || ''}
              onChange={(e) => {
                const val = e.target.value;
                if (val && val !== 'custom') {
                  setNewDomain(val);
                }
              }}
            >
              {blockedItems.map((item) => (
                <option key={item.id} value={item.name}>
                  [{item.type.toUpperCase()}] {item.name} ({item.isBlocked ? 'Blocked' : 'Unfiltered'})
                </option>
              ))}
              {blockedItems.length === 0 && <option value="">No configurations loaded</option>}
              <option value="custom">Type Custom Domain...</option>
            </select>
          </div>

          <div className="flex border border-outline p-1 bg-white">
            <input
              id="simulator-custom-domain"
              type="text"
              placeholder="Enter a website to test (e.g. reddit.com)"
              className="w-full text-xs font-mono font-bold p-1 bg-transparent text-primary outline-hidden"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              const cleaned = newDomain.trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?/, '');
              if (!cleaned) {
                alert('Please provide a simulation destination.');
                return;
              }

              // Check if matching blocklist item is set to blocked
              const matchedRule = blockedItems.find(item => item.name === cleaned || cleaned.includes(item.name));
              const isItemBlocked = matchedRule ? matchedRule.isBlocked : false;

              if (session.isActive && isItemBlocked) {
                // Show blocking overlay!
                (window as any).__triggerGlobalBlockScreen && (window as any).__triggerGlobalBlockScreen(cleaned);
              } else if (session.isActive && !isItemBlocked) {
                alert(`🔓 Access Allowed: "${cleaned}" is currently set to UNFILTERED. You can browse it freely during this session!`);
              } else {
                alert(`🔓 Access Allowed: No active focus session is ticking. You can access "${cleaned}" freely.`);
              }
            }}
            className="w-full shiny-button py-2.5 text-[10px] font-extrabold uppercase font-mono tracking-widest cursor-pointer"
          >
            🚀 TEST FOCUS SHIELD
          </button>
        </div>
      </section>
    </div>
  );
}

