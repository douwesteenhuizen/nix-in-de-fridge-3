
import React, { useState, useCallback, useRef } from 'react';
import { DietaryFilter, Recipe, AppView, SkillLevel } from './types';
import { analyzeFridgeImage } from './services/geminiService';
import { FilterBar } from './components/FilterBar';
import { RecipeCard } from './components/RecipeCard';
import { CookingMode } from './components/CookingMode';
import { ShoppingList } from './components/ShoppingList';

const DEFAULT_FILTERS: DietaryFilter[] = [
  { id: 'vegetarian', label: 'Vegetarisch', active: false },
  { id: 'vegan', label: 'Veganistisch', active: false },
  { id: 'gluten-free', label: 'Glutenvrij', active: false },
  { id: 'keto', label: 'Keto', active: false },
  { id: 'dairy-free', label: 'Zuivelvrij', active: false },
];

const InstallGuide = ({ onClose }: { onClose: () => void }) => (
  <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 animate-fade-in" onClick={onClose}>
    <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
      <button 
        onClick={onClose} 
        className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
      >
        <span className="material-icons-round text-slate-400">close</span>
      </button>

      <div className="text-center mb-6">
        <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
           <span className="material-icons-round text-4xl text-emerald-600">download_for_offline</span>
        </div>
        <h3 className="text-xl font-bold text-slate-800">App Installeren</h3>
        <p className="text-slate-500 text-sm mt-1">Voeg toe aan je startscherm voor de beste ervaring.</p>
      </div>

      <div className="space-y-4">
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
          <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
            <span className="material-icons-round text-slate-900">apple</span> iPhone (Safari)
          </h4>
          <ol className="text-sm text-slate-600 space-y-3">
            <li className="flex items-start gap-3">
              <span className="bg-white border border-gray-200 w-6 h-6 flex items-center justify-center rounded-full font-bold text-xs shrink-0 mt-0.5">1</span>
              <span>Tik op de <span className="font-bold">Deel-knop</span> <span className="inline-flex items-center justify-center bg-gray-200 rounded px-1 align-middle mx-1 h-5"><span className="material-icons-round text-sm">ios_share</span></span> onderaan.</span>
            </li>
            <li className="flex items-start gap-3">
               <span className="bg-white border border-gray-200 w-6 h-6 flex items-center justify-center rounded-full font-bold text-xs shrink-0 mt-0.5">2</span>
              <span>Scroll omlaag en kies <span className="font-bold">"Zet op beginscherm"</span>.</span>
            </li>
             <li className="flex items-start gap-3">
               <span className="bg-white border border-gray-200 w-6 h-6 flex items-center justify-center rounded-full font-bold text-xs shrink-0 mt-0.5">3</span>
              <span>Tik op <span className="font-bold">"Voeg toe"</span> rechtsboven.</span>
            </li>
          </ol>
        </div>

        <div className="text-center">
           <p className="text-xs text-gray-400 mt-4">Android? Tik op menu (⋮) → App installeren.</p>
        </div>
      </div>
      
      <button onClick={onClose} className="mt-6 w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors">
        Begrepen
      </button>
    </div>
  </div>
);

const App: React.FC = () => {
  const [view, setView] = useState<AppView>('home');
  const [filters, setFilters] = useState<DietaryFilter[]>(DEFAULT_FILTERS);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Intermediate');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [shoppingList, setShoppingList] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleToggleFilter = (id: string) => {
    setFilters(prev => prev.map(f => f.id === id ? { ...f, active: !f.active } : f));
  };

  const handleFileSelection = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);

    // Create promises to read all files
    const promises = Array.from(files).map((file: File) => {
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    try {
      const results = await Promise.all(promises);
      setPendingImages(prev => [...prev, ...results]);
      // Reset input so the same file can be selected again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setError("Fout bij het lezen van de foto's.");
    }
  };

  const removePendingImage = (index: number) => {
    setPendingImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleAnalyze = async () => {
    if (pendingImages.length === 0) return;

    setIsLoading(true);
    setError(null);

    try {
      const activeFilters = filters.filter(f => f.active).map(f => f.label);
      const result = await analyzeFridgeImage(pendingImages, activeFilters, skillLevel);
      setRecipes(result.recipes);
      setView('recipes');
      setPendingImages([]); // Clear images after successful analysis
    } catch (err: any) {
      setError(err.message || "Analyse mislukt. Probeer het opnieuw.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setView('cooking');
  };

  const handleAddToShoppingList = (items: string[]) => {
    setShoppingList(prev => [...prev, ...items]);
  };

  const handleRemoveFromShoppingList = (index: number) => {
    setShoppingList(prev => prev.filter((_, i) => i !== index));
  };

  const renderContent = () => {
    if (view === 'cooking' && selectedRecipe) {
      return (
        <CookingMode 
          recipe={selectedRecipe} 
          onClose={() => setView('recipes')} 
          onAddToShoppingList={handleAddToShoppingList}
        />
      );
    }

    if (view === 'shopping') {
      return (
        <ShoppingList 
          items={shoppingList} 
          onRemove={handleRemoveFromShoppingList}
          onClear={() => setShoppingList([])}
        />
      );
    }

    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full animate-pulse px-4">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-4 relative overflow-hidden">
            <span className="material-icons-round text-4xl text-emerald-500 animate-bounce">smart_toy</span>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2 text-center">Je foto's worden geanalyseerd...</h2>
          <p className="text-slate-500 text-center max-w-xs">Onze AI-chef ({skillLevel === 'Beginner' ? 'Beginner Mode' : 'Chef Mode'}) zoekt alle ingrediënten.</p>
        </div>
      );
    }

    if (view === 'home' && recipes.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center min-h-full p-8 text-center relative">
           {/* Hidden input for multiple files */}
           <input 
             type="file" 
             accept="image/*" 
             multiple
             ref={fileInputRef}
             onChange={handleFileSelection} 
             className="hidden" 
           />

           {pendingImages.length > 0 ? (
             // Staging Area for multiple images
             <div className="w-full max-w-lg animate-fade-in">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Geselecteerde Foto's</h2>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8 max-h-[50vh] overflow-y-auto p-2">
                  {pendingImages.map((img, idx) => (
                    <div key={idx} className="relative aspect-square bg-gray-100 rounded-xl overflow-hidden shadow-md group">
                       <img src={img} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                       <button 
                         onClick={() => removePendingImage(idx)}
                         className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 hover:bg-red-500 transition-colors"
                       >
                         <span className="material-icons-round text-sm">close</span>
                       </button>
                    </div>
                  ))}
                  
                  {/* Add More Button in Grid */}
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-emerald-400 hover:text-emerald-500 hover:bg-emerald-50 transition-all"
                  >
                    <span className="material-icons-round text-3xl mb-1">add_a_photo</span>
                    <span className="text-xs font-medium">Toevoegen</span>
                  </button>
                </div>

                {/* Skill Level Selector in Staging Area too */}
                <div className="mb-6">
                   <label className="block text-sm font-bold text-slate-600 mb-2">Jouw Kookniveau:</label>
                   <div className="flex bg-gray-100 p-1 rounded-xl">
                     {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((level) => (
                       <button
                         key={level}
                         onClick={() => setSkillLevel(level)}
                         className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                           skillLevel === level 
                             ? 'bg-white text-emerald-600 shadow-sm' 
                             : 'text-gray-500 hover:text-slate-700'
                         }`}
                       >
                         {level === 'Beginner' ? 'Beginner' : level === 'Intermediate' ? 'Gemiddeld' : 'Chef'}
                       </button>
                     ))}
                   </div>
                </div>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={handleAnalyze}
                    className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg shadow-lg hover:bg-emerald-700 hover:shadow-xl transition-all flex items-center justify-center gap-2"
                  >
                    <span className="material-icons-round">restaurant</span>
                    Start Analyse ({pendingImages.length})
                  </button>
                  <button 
                    onClick={() => setPendingImages([])}
                    className="text-slate-400 hover:text-red-500 text-sm py-2 transition-colors"
                  >
                    Alles wissen en opnieuw beginnen
                  </button>
                </div>
             </div>
           ) : (
             // Initial Empty State
             <>
                <button 
                  onClick={() => setShowInstallGuide(true)}
                  className="absolute top-4 right-4 hidden md:flex items-center gap-2 text-slate-400 hover:text-emerald-600 transition-colors text-sm font-medium"
                >
                  <span className="material-icons-round">install_mobile</span> Installeren
                </button>

                <div className="w-64 h-64 bg-gradient-to-tr from-emerald-100 to-teal-50 rounded-full flex items-center justify-center mb-8 shadow-inner transform transition-transform hover:scale-105 duration-500">
                    <span className="material-icons-round text-8xl text-emerald-300">kitchen</span>
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-4">Wat zit er in je koelkast?</h1>
                <p className="text-slate-600 mb-6 max-w-md leading-relaxed">
                  Maak foto's van je koelkast, vriezer of voorraadkast. Wij vinden de ingrediënten en vertellen je wat je kunt koken!
                </p>
                
                {/* Skill Level Selector */}
                <div className="w-full max-w-xs mb-8">
                   <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Kies je niveau</label>
                   <div className="flex bg-gray-100 p-1 rounded-xl">
                     {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((level) => (
                       <button
                         key={level}
                         onClick={() => setSkillLevel(level)}
                         className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                           skillLevel === level 
                             ? 'bg-white text-emerald-600 shadow-sm' 
                             : 'text-gray-400 hover:text-slate-600'
                         }`}
                       >
                         {level === 'Beginner' ? 'Beginner' : level === 'Intermediate' ? 'Basis' : 'Chef'}
                       </button>
                     ))}
                   </div>
                   <p className="text-xs text-center mt-2 text-slate-400 h-4">
                      {skillLevel === 'Beginner' && "Focus op voorbereiding en simpele stappen."}
                      {skillLevel === 'Intermediate' && "Standaard recepten voor de thuiskok."}
                      {skillLevel === 'Advanced' && "Meer vrijheid en complexere technieken."}
                   </p>
                </div>

                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-slate-900 font-pj rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 hover:bg-emerald-600 shadow-lg hover:shadow-xl"
                >
                  <span className="material-icons-round mr-2 group-hover:animate-pulse">camera_alt</span>
                  Scan Koelkast
                </button>
                
                <button 
                  onClick={() => setShowInstallGuide(true)}
                  className="mt-8 text-slate-400 hover:text-slate-600 text-sm underline decoration-slate-300 underline-offset-4 md:hidden"
                >
                  Hoe installeer ik deze app?
                </button>
             </>
           )}
           
           {error && <p className="mt-4 text-red-500 bg-red-50 px-4 py-2 rounded-lg text-sm border border-red-100">{error}</p>}
        </div>
      );
    }

    return (
      <div className="p-6 overflow-y-auto h-full">
        <div className="flex items-center justify-between mb-6">
           <div>
             <h2 className="text-2xl font-bold text-slate-800">Voorgestelde Recepten</h2>
             <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                Niveau: {skillLevel === 'Beginner' ? 'Beginner' : skillLevel === 'Intermediate' ? 'Gemiddeld' : 'Expert'}
             </span>
           </div>
           <button 
             onClick={() => {setRecipes([]); setView('home'); setPendingImages([]);}}
             className="text-sm font-medium text-slate-500 hover:text-emerald-600 flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all"
           >
             <span className="material-icons-round text-base">replay</span> Opnieuw Scannen
           </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-20">
          {recipes.map(recipe => (
            <RecipeCard key={recipe.id} recipe={recipe} onSelect={handleSelectRecipe} />
          ))}
        </div>
      </div>
    );
  };

  // Don't render layout for full screen modes
  if (view === 'cooking') {
    return (
      <>
        {renderContent()}
        {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}
      </>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-white overflow-hidden">
      {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}
      
      {/* Mobile Top Bar / Header */}
      <header className="md:hidden bg-white border-b border-gray-100 p-4 flex justify-between items-center z-20 sticky top-0 safe-area-pt">
        <div className="flex items-center gap-2" onClick={() => setView('home')}>
           <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-white font-bold shadow-sm">N</div>
           <span className="font-bold text-lg tracking-tight text-slate-800">Nix in de fridge</span>
        </div>
        <div className="flex items-center gap-4">
             <button onClick={() => setShowInstallGuide(true)} className="text-slate-400 hover:text-emerald-600">
                <span className="material-icons-round">info</span>
             </button>
             <div className="relative" onClick={() => setView('shopping')}>
                 <span className="material-icons-round text-slate-700">shopping_bag</span>
                 {shoppingList.length > 0 && (
                   <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border border-white">
                     {shoppingList.length}
                   </span>
                 )}
             </div>
        </div>
      </header>

      {/* Sidebar / Filters */}
      <div className={`${view === 'home' ? 'hidden md:block' : 'block'}`}>
         <FilterBar filters={filters} onToggle={handleToggleFilter} />
      </div>

      {/* Main Content Area */}
      <main className="flex-grow h-full relative overflow-hidden bg-gray-50 md:rounded-tl-3xl border-t md:border-l border-gray-200 shadow-inner">
        {renderContent()}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden bg-white border-t border-gray-100 flex justify-around p-3 safe-area-pb z-30">
        <button 
          onClick={() => { if(recipes.length > 0) setView('recipes'); else setView('home'); }}
          className={`flex flex-col items-center transition-colors ${view === 'recipes' || view === 'home' ? 'text-emerald-600' : 'text-gray-400'}`}
        >
          <span className="material-icons-round">restaurant_menu</span>
          <span className="text-[10px] font-medium mt-1">Recepten</span>
        </button>
        
        {/* Camera Button - Action depends on state */}
        {view === 'home' && pendingImages.length > 0 ? (
           <button 
              onClick={handleAnalyze}
              className="w-14 h-14 bg-emerald-500 rounded-full flex items-center justify-center -mt-6 shadow-lg border-4 border-white text-white hover:bg-emerald-600 transition-colors"
           >
             <span className="material-icons-round">check</span>
           </button>
        ) : (
           <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-14 h-14 bg-slate-900 rounded-full flex items-center justify-center -mt-6 shadow-lg border-4 border-white text-white hover:bg-emerald-600 transition-colors"
           >
             <span className="material-icons-round">camera_alt</span>
           </button>
        )}
        
        <button 
          onClick={() => setView('shopping')}
          className={`flex flex-col items-center transition-colors ${view === 'shopping' ? 'text-emerald-600' : 'text-gray-400'}`}
        >
          <div className="relative">
            <span className="material-icons-round">shopping_cart</span>
            {shoppingList.length > 0 && (
               <span className="absolute -top-1 -right-2 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border border-white">
                 {shoppingList.length}
               </span>
            )}
          </div>
          <span className="text-[10px] font-medium mt-1">Lijst</span>
        </button>
      </nav>
    </div>
  );
};

export default App;