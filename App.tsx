import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProductCard } from './components/ProductCard';
import { CartDrawer } from './components/CartDrawer';
import { Button } from './components/ui/Button';
import { products as initialProducts } from './data';
import { Product, CartItem, ViewState, BlogPost } from './types';
import { 
  ChevronRight, Zap, Shield, Truck, Play, Calendar, User, Tag, Send, 
  CheckCircle, Package, Clock, DollarSign, Hammer, Repeat, AlertTriangle, 
  X, ArrowLeft, ArrowRight, Phone, Sliders, Briefcase, Settings, Users, PenTool, 
  Wrench, HeartHandshake, Banknote, FileText, Lock, Mail, CreditCard,
  Target, Lightbulb, Wifi, Database, Laptop, Tablet, BarChart3, CloudOff,
  ClipboardList, RefreshCw, Factory, ArrowRightLeft
} from 'lucide-react';

// Replace with your deployed Web App URL from Google Apps Script
const BACKEND_URL = "https://script.google.com/macros/s/AKfycbx8LAGEPTMfh1lsctMBSHMlSuiJSwyCp233x03Ky0wTlYf_AVSDiUvRDIeHNChvQ0pf1A/exec";

// Default Images (Fallbacks)
const DEFAULT_HERO = "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?q=80&w=2069&auto=format&fit=crop";

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('HOME');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Subscription Modal State
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [hasSeenModal, setHasSeenModal] = useState(false);

  // Custom Plan State
  const [customGunCount, setCustomGunCount] = useState(10);
  const [customFrequency, setCustomFrequency] = useState('monthly');
  const [customServiceLevel, setCustomServiceLevel] = useState('priority');
  const [customDownPayment, setCustomDownPayment] = useState(2500);
  const [billingCycle, setBillingCycle] = useState('monthly');

  // State for dynamic content
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]); // Start Empty
  const [isLoadingBlog, setIsLoadingBlog] = useState(true); // Loading State
  const [heroImage, setHeroImage] = useState<string>(DEFAULT_HERO);
  const [aboutHeroImage, setAboutHeroImage] = useState<string>(DEFAULT_HERO);

  // Scroll to top on view change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentView]);

  // Helper to sanitize product names to match Drive folder naming convention
  const sanitizeName = (name: string) => name.replace(/[^a-zA-Z0-9 ]/g, "");

  // Function to apply asset data to state
  const applyAssets = (data: any) => {
    if (!data.assets) return;

    // 1. Update Hero
    if (data.assets.site && data.assets.site.hero_bg) {
      setHeroImage(data.assets.site.hero_bg);
    }
    // 2. Update About Hero
    if (data.assets.site && data.assets.site.about_hero) {
      setAboutHeroImage(data.assets.site.about_hero);
    }

    // 3. Update Products
    setProducts(prevProducts => prevProducts.map(p => {
      const folderName = sanitizeName(p.name);
      const driveImage = data.assets.products[folderName];
      if (driveImage) {
        return { ...p, image: driveImage };
      }
      return p;
    }));

    // 4. Update Blog Posts
    if (data.assets.blogPosts && Array.isArray(data.assets.blogPosts)) {
      setBlogPosts(data.assets.blogPosts);
    }
  };

  // Load assets from Local Storage AND Google Drive via App Script
  useEffect(() => {
    const fetchAssets = async () => {
      // A. Try Local Storage First (Instant Load) - Skip for Blog to ensure freshness/emptiness
      const cachedData = localStorage.getItem('rfe_assets_cache_v1');
      if (cachedData) {
        try {
          console.log("Loading assets from local cache...");
          const parsed = JSON.parse(cachedData);
          applyAssets(parsed);
          // Don't trust cache for blog loading state, force fetch
        } catch (e) {
          console.warn("Invalid cache", e);
        }
      }

      // B. Fetch Fresh Data (Background Update)
      try {
        console.log("Fetching fresh assets from backend...");
        setIsLoadingBlog(true);
        const response = await fetch(BACKEND_URL);
        const data = await response.json();
        
        if (data.status === 'success' && data.assets) {
          applyAssets(data);
          localStorage.setItem('rfe_assets_cache_v1', JSON.stringify(data));
        }
      } catch (e) {
        console.warn("Could not fetch dynamic assets.", e);
      } finally {
        setIsLoadingBlog(false);
      }
    };

    fetchAssets();
  }, []);

  // Pop-up Logic
  useEffect(() => {
    const sessionSeen = sessionStorage.getItem('rfe_sub_modal_seen');
    if (sessionSeen) {
        setHasSeenModal(true);
        return;
    }
    
    // Don't show modal on sub pages or legal pages
    const isSpecialPage = currentView.startsWith('SUB_') || currentView === 'SUBSCRIPTION' || currentView === 'PRIVACY' || currentView === 'TERMS';

    const timer = setTimeout(() => {
      if (!hasSeenModal && !isSpecialPage) {
        setIsSubModalOpen(true);
        setHasSeenModal(true);
        sessionStorage.setItem('rfe_sub_modal_seen', 'true');
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [hasSeenModal, currentView]);

  // Cart Logic
  const addToCart = (product: Product) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setNotification(`${product.name} added to cart`);
    setTimeout(() => setNotification(null), 3000);
  };

  const removeFromCart = (id: number) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const submitOrder = async () => {
    setIsSubmitting(true);
    const orderData = {
      action: 'order',
      items: cartItems,
      total: cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0),
      email: 'user@example.com',
      shippingAddress: '123 Test St',
    };

    try {
      await fetch(BACKEND_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify(orderData)
      });
      setCartItems([]);
      setIsCartOpen(false);
      setNotification("Order placed successfully!");
      setTimeout(() => setNotification(null), 5000);
    } catch (e) {
      console.error(e);
      setNotification("Error placing order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitCustomQuote = async () => {
    setIsSubmitting(true);
    const leadData = {
      action: 'lead',
      name: 'Custom Fleet Builder',
      email: 'custom@example.com', 
      type: 'Custom Plan',
      message: `Quote Request: ${customGunCount} guns, Swap: ${customFrequency}, Down: $${customDownPayment}, Billing: ${billingCycle}, Service: ${customServiceLevel}.`
    };

    try {
      await fetch(BACKEND_URL, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify(leadData)
      });
      setNotification("Quote requested! Our engineering team will contact you.");
      setTimeout(() => setNotification(null), 5000);
      setCurrentView('SUBSCRIPTION');
    } catch (e) {
       setNotification("Error sending request.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Views ---

  const renderHome = () => (
    <>
      <div className="relative h-screen min-h-[600px] flex items-center justify-center overflow-hidden clip-hero">
        <div className="absolute inset-0 bg-black">
          <img 
            src={heroImage} 
            alt="Spray Foam Rig" 
            className="w-full h-full object-cover opacity-85" 
            loading="eager" // High priority for LCP
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent" />
        </div>
        
        <div className="relative container mx-auto px-6 z-10 pt-20">
          <div className="max-w-4xl">
            <div className="inline-block bg-rfe-yellow text-black font-bold uppercase tracking-widest text-xs px-3 py-1 mb-6 transform -skew-x-12">
              <span className="skew-x-12 block">Industrial Grade. Field Proven.</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-black text-white uppercase italic leading-[0.9] mb-6 drop-shadow-lg">
              Professional <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rfe-red to-rfe-red-dark">Foam Solutions</span>
            </h1>
            <h2 className="text-2xl md:text-3xl font-display font-bold text-white uppercase italic mb-8">
              Equipment • Training • Software
            </h2>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => setCurrentView('CATALOG')} icon={<ChevronRight className="w-5 h-5" />}>
                View Catalog
              </Button>
              <Button variant="outline" className="!border-white !text-white hover:!bg-white hover:!text-black" onClick={() => setCurrentView('SUBSCRIPTION')}>
                Our Services
              </Button>
            </div>
          </div>
        </div>
      </div>

      <section className="py-20 bg-white relative">
        <div className="container mx-auto px-6">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-display font-black text-rfe-text uppercase italic">
                Heavy Hitters <span className="text-rfe-red">.</span>
              </h2>
              <p className="text-rfe-muted mt-2">Equipment built to last. No planned obsolescence.</p>
            </div>
            <Button variant="secondary" onClick={() => setCurrentView('CATALOG')}>View All</Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {products.slice(0, 3).map(product => (
              <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 bg-rfe-red relative overflow-hidden">
        <div className="absolute inset-0 bg-industrial-pattern opacity-10" />
        <div className="container mx-auto px-6 relative z-10 text-center">
          <Zap className="w-16 h-16 text-rfe-yellow mx-auto mb-6" />
          <h2 className="text-4xl md:text-6xl font-display font-black text-white uppercase italic mb-6">
            Zero Downtime. Maximum Yield.
          </h2>
          <p className="text-white/80 text-xl max-w-2xl mx-auto mb-10">
            Stop burning daylight rebuilding guns on the tailgate. With the RFE Subscription, you swap to a fresh gun instantly and keep the meter running. No downtime, just production.
          </p>
          <Button variant="accent" size="lg" onClick={() => setCurrentView('SUBSCRIPTION')}>
            See Plans & Pricing
          </Button>
        </div>
      </section>
    </>
  );

  const renderSoftware = () => (
    <div className="bg-white min-h-screen">
      {/* Software Hero */}
      <div className="bg-black text-white pt-24 pb-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-industrial-pattern opacity-10" />
        <div className="absolute right-0 top-0 w-1/2 h-full bg-gradient-to-l from-rfe-red/20 to-transparent" />
        
        <div className="container mx-auto px-6 relative z-10 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-block bg-rfe-yellow text-black font-bold uppercase tracking-widest text-xs px-3 py-1 mb-6 transform -skew-x-12">
              <span className="skew-x-12 block">Estimate to Execution</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-display font-black text-white uppercase italic leading-none mb-6">
              Close The <br/><span className="text-rfe-red">Loop.</span>
            </h1>
            <p className="text-xl text-gray-300 mb-8 max-w-xl font-light leading-relaxed">
              The estimating app tells you what <em>should</em> happen. The Rig Dashboard tells you what <em>is</em> happening. Transform your trailer into a smart command center.
            </p>
            <div className="flex gap-4">
              <Button variant="primary" onClick={() => window.location.href = '#workflow'}>See The Workflow</Button>
              <Button variant="outline" className="!text-white !border-white hover:!bg-white hover:!text-black">Request Demo</Button>
            </div>
          </div>
          {/* Dashboard Graphic Representation */}
          <div className="relative">
             <div className="bg-gray-800 border-4 border-gray-700 rounded-lg p-2 shadow-2xl transform rotate-1 hover:rotate-0 transition-transform duration-500">
                <div className="bg-black aspect-video rounded flex items-center justify-center relative overflow-hidden">
                   <div className="absolute inset-0 flex flex-col p-6">
                      <div className="flex justify-between items-center border-b border-gray-700 pb-4 mb-4">
                         <span className="text-rfe-red font-display font-black uppercase">JOB #2491-B</span>
                         <span className="text-green-500 font-mono text-xs">● ONLINE</span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 flex-1">
                         <div className="bg-gray-900 p-4 rounded border border-gray-800">
                            <span className="text-xs text-gray-500 uppercase">Chemical A</span>
                            <div className="text-3xl font-mono text-white">450 <span className="text-sm">lbs</span></div>
                            <div className="w-full h-1 bg-gray-700 mt-2"><div className="w-3/4 h-full bg-blue-500"></div></div>
                         </div>
                         <div className="bg-gray-900 p-4 rounded border border-gray-800">
                            <span className="text-xs text-gray-500 uppercase">Chemical B</span>
                            <div className="text-3xl font-mono text-white">448 <span className="text-sm">lbs</span></div>
                            <div className="w-full h-1 bg-gray-700 mt-2"><div className="w-3/4 h-full bg-rfe-red"></div></div>
                         </div>
                         <div className="col-span-2 bg-gray-900 p-4 rounded border border-gray-800 flex items-center justify-between">
                            <div>
                              <span className="text-xs text-gray-500 uppercase">Yield Efficiency</span>
                              <div className="text-4xl font-mono text-white">98.2%</div>
                            </div>
                            <BarChart3 className="w-12 h-12 text-gray-600" />
                         </div>
                      </div>
                   </div>
                </div>
             </div>
             {/* Raspberry Pi Device Badge */}
             <div className="absolute -bottom-6 -left-6 bg-rfe-red text-white p-4 shadow-lg transform -skew-x-6 border-2 border-white">
                <div className="skew-x-6 flex items-center gap-2">
                   <Zap className="w-5 h-5 fill-white" />
                   <span className="font-bold uppercase tracking-wider text-sm">Powered by Pi</span>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* The Gap Problem Section */}
      <div className="py-24 bg-gray-50 border-b border-gray-200">
         <div className="container mx-auto px-6 max-w-5xl">
            <div className="flex flex-col md:flex-row gap-16 items-center">
               <div className="flex-1">
                  <h2 className="text-4xl font-display font-black text-rfe-text uppercase italic mb-6">The Gap Between <br/><span className="text-rfe-muted">Theory & Reality</span></h2>
                  <div className="space-y-8">
                     <div className="flex gap-4">
                        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center shrink-0">
                           <Laptop className="w-6 h-6 text-gray-500" />
                        </div>
                        <div>
                           <h4 className="font-bold uppercase text-lg">The Office (Theory)</h4>
                           <p className="text-rfe-muted text-sm">You bid the job based on perfect conditions. You expect 100% yield. You expect the crew to start at 8:00 AM sharp.</p>
                        </div>
                     </div>
                     <div className="w-px h-12 bg-gray-300 ml-6 -my-4"></div>
                     <div className="flex gap-4">
                        <div className="w-12 h-12 bg-rfe-red rounded-full flex items-center justify-center shrink-0 shadow-glow-red">
                           <Truck className="w-6 h-6 text-white" />
                        </div>
                        <div>
                           <h4 className="font-bold uppercase text-lg text-rfe-red">The Rig (Reality)</h4>
                           <p className="text-rfe-text font-medium text-sm">Cold chemical. Hose clogs. Long lunches. Actual yield drops to 85%. Profit evaporates before the invoice is sent.</p>
                        </div>
                     </div>
                  </div>
               </div>
               <div className="md:w-1/2 bg-white p-8 shadow-xl border-l-4 border-rfe-red">
                  <h3 className="font-display font-black uppercase text-xl mb-4">The Solution: Real-Time Truth</h3>
                  <p className="text-rfe-muted mb-6">
                     Our software bridges this gap. Push the estimate from the office directly to the <strong>Rig Dashboard</strong>. The crew sees exactly what needs to be done. You see exactly what they are doing.
                  </p>
                  <ul className="space-y-3">
                     <li className="flex items-center gap-2 font-bold text-sm"><CheckCircle className="w-4 h-4 text-rfe-red" /> Digital Work Orders</li>
                     <li className="flex items-center gap-2 font-bold text-sm"><CheckCircle className="w-4 h-4 text-rfe-red" /> Crew Timeclock</li>
                     <li className="flex items-center gap-2 font-bold text-sm"><CheckCircle className="w-4 h-4 text-rfe-red" /> Material Tracking</li>
                  </ul>
               </div>
            </div>
         </div>
      </div>

      {/* Hardware Features */}
      <div className="py-24 container mx-auto px-6">
         <div className="text-center mb-16">
            <span className="text-rfe-red font-bold tracking-[0.3em] uppercase mb-2 block">Hardware Moat</span>
            <h2 className="text-4xl md:text-5xl font-display font-black text-rfe-text uppercase italic">
               Built For The Field
            </h2>
         </div>

         <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-white border border-gray-200 p-8 hover:border-rfe-red transition-colors group">
               <div className="bg-rfe-black w-14 h-14 flex items-center justify-center mb-6 transform -skew-x-12">
                  <Tablet className="w-8 h-8 text-white skew-x-12" />
               </div>
               <h3 className="font-display font-black text-2xl uppercase italic mb-3">Rugged Dashboard</h3>
               <p className="text-rfe-muted mb-4">
                  A dedicated Raspberry Pi touchscreen mounted in the rig. It's the "crew's eyes." No more paper tickets getting lost in the trash.
               </p>
            </div>
             {/* Feature 2 */}
            <div className="bg-white border border-gray-200 p-8 hover:border-rfe-red transition-colors group">
               <div className="bg-rfe-black w-14 h-14 flex items-center justify-center mb-6 transform -skew-x-12">
                  <CloudOff className="w-8 h-8 text-white skew-x-12" />
               </div>
               <h3 className="font-display font-black text-2xl uppercase italic mb-3">Zero Data Loss</h3>
               <p className="text-rfe-muted mb-4">
                  <strong>Local Buffering Technology.</strong> If the rig enters a dead zone, the dashboard stores all data locally. It syncs via a single POST request the second it reconnects.
               </p>
            </div>
             {/* Feature 3 */}
            <div className="bg-white border border-gray-200 p-8 hover:border-rfe-red transition-colors group">
               <div className="bg-rfe-black w-14 h-14 flex items-center justify-center mb-6 transform -skew-x-12">
                  <BarChart3 className="w-8 h-8 text-white skew-x-12" />
               </div>
               <h3 className="font-display font-black text-2xl uppercase italic mb-3">Automated Reports</h3>
               <p className="text-rfe-muted mb-4">
                  The system generates a "Planned vs. Actual" PDF instantly upon job completion. See your waste percentage and true margins immediately.
               </p>
            </div>
         </div>
      </div>

      {/* NEW: Workflow Section (Replacing Tiers) */}
      <div id="workflow" className="bg-rfe-lightGray py-24">
         <div className="container mx-auto px-6 max-w-6xl">
            <div className="text-center mb-16">
              <span className="text-rfe-red font-bold tracking-[0.3em] uppercase mb-4 block">Process For Ultimate Efficiency</span>
              <h2 className="text-4xl md:text-5xl font-display font-black text-rfe-text uppercase italic">
                 The Inventory Feedback Loop
              </h2>
            </div>
            
            {/* Steps Container */}
            <div className="relative">
               {/* Connecting Line (Desktop) */}
               <div className="hidden md:block absolute top-12 left-0 w-full h-1 bg-gray-300 -z-10"></div>
               
               <div className="grid md:grid-cols-3 gap-8">
                  
                  {/* Step 1: Office */}
                  <div className="bg-white p-8 relative shadow-lg group hover:-translate-y-2 transition-transform duration-300">
                     <div className="w-24 h-24 bg-rfe-black text-white flex items-center justify-center rounded-full border-8 border-rfe-lightGray mx-auto mb-6 relative z-10">
                        <ClipboardList className="w-10 h-10" />
                     </div>
                     <div className="text-center">
                        <span className="bg-rfe-red text-white text-xs font-bold px-2 py-1 uppercase rounded mb-3 inline-block">Step 1</span>
                        <h3 className="text-2xl font-display font-black uppercase italic mb-3">Estimate & Allocate</h3>
                        <p className="text-rfe-muted text-sm leading-relaxed">
                           Build the bid in the app. The system checks <strong>current inventory levels</strong>. It reserves specific chemical lots (A/B) for this job ID before the truck ever leaves.
                        </p>
                     </div>
                  </div>

                  {/* Step 2: Field */}
                  <div className="bg-white p-8 relative shadow-lg group hover:-translate-y-2 transition-transform duration-300 border-t-4 border-rfe-yellow">
                     <div className="w-24 h-24 bg-rfe-yellow text-black flex items-center justify-center rounded-full border-8 border-rfe-lightGray mx-auto mb-6 relative z-10">
                        <Tablet className="w-10 h-10" />
                     </div>
                     <div className="text-center">
                        <span className="bg-black text-white text-xs font-bold px-2 py-1 uppercase rounded mb-3 inline-block">Step 2</span>
                        <h3 className="text-2xl font-display font-black uppercase italic mb-3">Field Execution</h3>
                        <p className="text-rfe-muted text-sm leading-relaxed">
                           Job data syncs to the <strong>Rig Dashboard</strong>. The crew sees allocated material. As they spray, usage is tracked in real-time against the estimate.
                        </p>
                     </div>
                  </div>

                  {/* Step 3: Reconcile */}
                  <div className="bg-white p-8 relative shadow-lg group hover:-translate-y-2 transition-transform duration-300">
                     <div className="w-24 h-24 bg-rfe-red text-white flex items-center justify-center rounded-full border-8 border-rfe-lightGray mx-auto mb-6 relative z-10">
                        <ArrowRightLeft className="w-10 h-10" />
                     </div>
                     <div className="text-center">
                        <span className="bg-rfe-red text-white text-xs font-bold px-2 py-1 uppercase rounded mb-3 inline-block">Step 3</span>
                        <h3 className="text-2xl font-display font-black uppercase italic mb-3">Reconcile & Restock</h3>
                        <p className="text-rfe-muted text-sm leading-relaxed">
                           Job closes. Actual usage syncs back. <strong>Inventory is deducted instantly</strong>. Job costing is finalized, and reorder alerts are triggered if stock is low.
                        </p>
                     </div>
                  </div>

               </div>
            </div>

            {/* Inventory Intelligence Callout */}
            <div className="mt-16 bg-black text-white p-8 md:p-12 relative overflow-hidden rounded-sm transform md:skew-x-[-6deg]">
               <div className="md:skew-x-[6deg] relative z-10 flex flex-col md:flex-row items-center gap-8">
                  <div className="shrink-0 p-4 border-2 border-rfe-red rounded-full">
                     <Package className="w-12 h-12 text-rfe-red" />
                  </div>
                  <div className="flex-1">
                     <h3 className="text-3xl font-display font-black uppercase italic mb-2">Inventory Intelligence</h3>
                     <p className="text-gray-400 text-lg">
                        Never show up to a job short on foam again. Knowing exactly what you have on hand means you can bid with confidence and order with precision.
                     </p>
                  </div>
                  <Button variant="accent">Start Tracking</Button>
               </div>
               {/* Background decoration */}
               <div className="absolute top-0 right-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
            </div>

         </div>
      </div>
    </div>
  );

  const renderCatalog = () => (
    <div className="py-12 container mx-auto px-6 min-h-screen">
      <div className="mb-12 pt-10">
        <h2 className="text-4xl font-display font-black text-rfe-text uppercase italic border-l-8 border-rfe-red pl-6">
          Equipment Catalog
        </h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
        {products.map(product => (
          <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
        ))}
      </div>
    </div>
  );

  const renderBlog = () => (
    <div className="py-12 container mx-auto px-6 min-h-screen">
      <div className="mb-16 pt-10 text-center">
         <span className="text-rfe-red font-bold tracking-[0.3em] uppercase mb-4 block">Industry Insights</span>
        <h2 className="text-4xl md:text-5xl font-display font-black text-rfe-text uppercase italic">
          News & Updates
        </h2>
      </div>

      {isLoadingBlog ? (
        <div className="flex flex-col items-center justify-center py-32">
          <div className="animate-spin w-12 h-12 border-4 border-rfe-red border-t-transparent rounded-full mb-6"></div>
          <p className="text-rfe-text font-bold uppercase tracking-widest animate-pulse">Syncing with HQ...</p>
        </div>
      ) : blogPosts.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 border border-gray-200">
          <div className="inline-block p-4 bg-white rounded-full mb-4 shadow-sm">
             <Briefcase className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-xl font-display font-black uppercase text-rfe-text mb-2">No Updates Yet</h3>
          <p className="text-rfe-muted">Check back soon for news.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map(post => (
            <article key={post.id} className="bg-white border border-gray-200 flex flex-col group hover:border-rfe-red transition-all duration-300 shadow-sm hover:shadow-xl">
              <div className="h-64 overflow-hidden relative bg-gray-100">
                {post.image ? (
                   <img src={post.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={post.title} />
                ) : (
                   <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-400">
                      <Zap className="w-12 h-12" />
                   </div>
                )}
                
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  {post.tags.map(tag => (
                    <span key={tag} className="bg-rfe-red text-white text-[0.65rem] font-bold px-2 py-1 uppercase tracking-wider transform -skew-x-12">
                        <span className="skew-x-12 block">{tag}</span>
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="p-8 flex flex-col flex-grow">
                <div className="flex items-center gap-4 text-xs text-rfe-muted font-bold uppercase tracking-wider mb-4 border-b border-gray-100 pb-4">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3 text-rfe-red" /> {post.date}</span>
                  <span className="flex items-center gap-1"><User className="w-3 h-3 text-rfe-red" /> {post.author}</span>
                </div>
                
                <h3 className="text-xl font-display font-black text-rfe-text uppercase italic mb-4 leading-tight group-hover:text-rfe-red transition-colors">
                  {post.title}
                </h3>
                
                <p className="text-rfe-muted mb-6 text-sm leading-relaxed line-clamp-3">
                  {post.excerpt}
                </p>
                
                <div className="mt-auto">
                    <button className="text-rfe-black font-black uppercase text-xs tracking-widest flex items-center gap-2 group/btn hover:text-rfe-red transition-colors">
                    Read Story <ArrowRight className="w-4 h-4 transform group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );

  const renderService = () => (
    <div className="min-h-screen py-24 bg-white">
      {/* Hero */}
      <div className="container mx-auto px-6 max-w-6xl mb-20 text-center">
        <div className="inline-block bg-rfe-red text-white px-4 py-1 font-black uppercase italic transform -skew-x-12 mb-6">
           <span className="skew-x-12 block">Solutions & Strategy</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-display font-black text-rfe-text uppercase italic mb-6">
           Spray Foam Can Be A <br/><span className="text-rfe-red">Real Pain.</span>
        </h1>
        <p className="text-xl text-rfe-muted max-w-3xl mx-auto leading-relaxed">
           We want to help. Our goal is <strong>zero downtime</strong> and quick solutions to problems. Whether it's a crew that doesn't know how to clean a gun, or a bidding process that's losing you money, we are here to consult and solve.
        </p>
      </div>

      {/* Guarantee Banner */}
      <div className="bg-rfe-yellow text-black py-12 mb-20 transform -skew-y-2">
         <div className="container mx-auto px-6 text-center transform skew-y-2">
            <h2 className="text-3xl font-display font-black uppercase italic mb-2">The RFE Guarantee</h2>
            <p className="text-xl font-bold">We guarantee to make you more money with less stress.</p>
         </div>
      </div>

      {/* Services Grid */}
      <div className="container mx-auto px-6 max-w-6xl">
        <div className="grid md:grid-cols-2 gap-12 mb-20">
           
           {/* Onsite Training */}
           <div className="bg-gray-50 p-10 border-t-4 border-rfe-red shadow-lg group hover:bg-white transition-colors">
              <Users className="w-12 h-12 text-rfe-red mb-6" />
              <h3 className="text-2xl font-display font-black uppercase mb-4">Onsite Training</h3>
              <p className="text-rfe-muted mb-6">
                We come to your shop or job site. We don't just teach "theory"; we teach your crew how to keep the rig running in the real world.
              </p>
              <ul className="space-y-3 mb-8 text-sm font-bold text-gray-700">
                <li className="flex gap-2 items-center"><CheckCircle className="w-4 h-4 text-rfe-red"/> Proper Startup/Shutdown Procedures</li>
                <li className="flex gap-2 items-center"><CheckCircle className="w-4 h-4 text-rfe-red"/> Gun Maintenance & Rebuilds</li>
                <li className="flex gap-2 items-center"><CheckCircle className="w-4 h-4 text-rfe-red"/> Ratio Monitoring & Troubleshooting</li>
              </ul>
              <Button onClick={() => setCurrentView('SUPPORT')}>Book Training Day</Button>
           </div>
           
           {/* Business Consulting */}
           <div className="bg-gray-50 p-10 border-t-4 border-rfe-black shadow-lg group hover:bg-white transition-colors">
              <Briefcase className="w-12 h-12 text-rfe-black mb-6" />
              <h3 className="text-2xl font-display font-black uppercase mb-4">Business Consulting</h3>
              <p className="text-rfe-muted mb-6">
                Stop guessing your margins. We analyze your operation to find where money is leaking—from chemical yield to equipment overhead.
              </p>
              <ul className="space-y-3 mb-8 text-sm font-bold text-gray-700">
                <li className="flex gap-2 items-center"><CheckCircle className="w-4 h-4 text-black"/> Profit Margin Analysis</li>
                <li className="flex gap-2 items-center"><CheckCircle className="w-4 h-4 text-black"/> Equipment Lifecycle Planning</li>
                <li className="flex gap-2 items-center"><CheckCircle className="w-4 h-4 text-black"/> Workflow Optimization</li>
              </ul>
              <Button variant="secondary" onClick={() => setCurrentView('SUPPORT')}>Request Audit</Button>
           </div>
        </div>

        {/* Feature: Gun Subscription Integration */}
        <div className="bg-black text-white p-12 relative overflow-hidden rounded-sm">
           <div className="absolute top-0 right-0 w-64 h-64 bg-rfe-red opacity-20 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
           <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
              <div className="flex-1">
                 <div className="flex items-center gap-3 mb-4 text-rfe-yellow">
                    <Zap className="w-6 h-6" />
                    <span className="font-bold uppercase tracking-widest text-sm">Our #1 Solution</span>
                 </div>
                 <h2 className="text-4xl font-display font-black uppercase italic mb-6">
                    Why We Launched The <br/> Gun Subscription
                 </h2>
                 <p className="text-gray-300 text-lg mb-8 leading-relaxed">
                    We analyzed hundreds of downtime incidents. The result? 80% of downtime is caused by dirty or malfunctioning guns. We created the subscription service to remove this variable entirely. Let us handle the maintenance.
                 </p>
                 <Button variant="accent" onClick={() => setCurrentView('SUBSCRIPTION')}>Eliminate Gun Issues</Button>
              </div>
              <div className="md:w-1/3 border-2 border-white/20 p-6 transform rotate-2">
                 <h4 className="font-bold uppercase text-center mb-4 text-gray-400">Downtime Reduction</h4>
                 <div className="text-6xl font-black text-center text-white mb-2">94%</div>
                 <p className="text-center text-xs text-gray-500 uppercase">Average reduction in gun-related downtime for subscribers.</p>
              </div>
           </div>
        </div>

      </div>
    </div>
  );

  const renderAbout = () => (
    <>
      {/* Hero Section with Image */}
      <div className="relative h-[60vh] min-h-[500px] flex items-center justify-center overflow-hidden clip-hero mb-12">
          <div className="absolute inset-0 bg-black">
              <img src={aboutHeroImage} alt="About RFE" className="w-full h-full object-cover opacity-70" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
          </div>
          <div className="relative container mx-auto px-6 text-center z-10">
              <div className="inline-block bg-rfe-black text-white px-4 py-2 font-black uppercase italic transform -skew-x-12 mb-6">
                  <span className="skew-x-12 block">Est. 2010</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-display font-black text-white uppercase italic mb-4 drop-shadow-lg">
                  Built By Sprayers, <br/> <span className="text-rfe-red">For Sprayers.</span>
              </h1>
          </div>
      </div>

      {/* Content Section */}
      <div className="container mx-auto px-6 max-w-4xl pb-24">
           <div className="text-lg text-rfe-muted leading-relaxed space-y-6 text-left border-l-4 border-rfe-red pl-8 my-12 bg-gray-50 p-8 shadow-sm">
              <p>
                My name is Ryan Russell. I grew up on a farm where if something broke, you didn't buy a new one—you fixed it. That upbringing taught me the value of hard work, honesty, and reliable gear.
              </p>
              <p>
                I've spent the last 20 years in the spray foam business, learning every inch of these rigs. RFE is built on those same small-town Christian values I was raised with: treat people right, stand behind your work, and never sell a man something he doesn't need.
              </p>
              <p>
                We believe in <strong>Repairability over Replacement</strong>. When you call us, you're not talking to a corporate suit; you're talking to a family-run business that understands your livelihood depends on this equipment running today, not next week.
              </p>
           </div>
           
           <div className="grid grid-cols-3 gap-6 pt-12 border-t border-gray-100 text-center">
              <div>
                 <h3 className="text-4xl font-black text-rfe-text">20+</h3>
                 <p className="text-xs uppercase font-bold text-gray-400">Years Experience</p>
              </div>
              <div>
                 <h3 className="text-4xl font-black text-rfe-text">5k+</h3>
                 <p className="text-xs uppercase font-bold text-gray-400">Guns Rebuilt</p>
              </div>
              <div>
                 <h3 className="text-4xl font-black text-rfe-text">100%</h3>
                 <p className="text-xs uppercase font-bold text-gray-400">Family Owned</p>
              </div>
           </div>
      </div>
    </>
  );

  const renderFinancing = () => (
     <div className="min-h-screen py-24 bg-white">
      <div className="container mx-auto px-6 max-w-5xl">
        <div className="flex flex-col md:flex-row items-center gap-12 mb-16">
           <div className="flex-1">
              <h1 className="text-5xl font-display font-black text-rfe-text uppercase italic mb-6">Grow Now. <span className="text-rfe-red">Pay Later.</span></h1>
              <p className="text-lg text-rfe-muted mb-8">
                Capital shouldn't bottleneck your growth. We partner with industry-specific lenders who understand the value of spray rigs. Get approved in hours, not weeks.
              </p>
              <div className="flex flex-col gap-4">
                 <div className="flex items-center gap-4 bg-gray-50 p-4 border border-gray-200">
                    <Banknote className="w-8 h-8 text-green-600" />
                    <div>
                       <h4 className="font-bold uppercase">0% APR for 12 Months</h4>
                       <p className="text-xs text-gray-500">On qualified rig packages over $40k.</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-4 bg-gray-50 p-4 border border-gray-200">
                    <FileText className="w-8 h-8 text-blue-600" />
                    <div>
                       <h4 className="font-bold uppercase">Section 179 Tax Deductions</h4>
                       <p className="text-xs text-gray-500">Write off 100% of the equipment cost this year.</p>
                    </div>
                 </div>
              </div>
           </div>
           <div className="md:w-1/3 bg-rfe-red p-8 text-white text-center transform skew-x-[-3deg] shadow-xl">
              <div className="skew-x-[3deg]">
                 <h3 className="font-display font-black text-2xl uppercase italic mb-4">Apply Today</h3>
                 <p className="text-sm mb-6 opacity-90">No impact to credit score to check rates.</p>
                 <Button variant="accent" onClick={() => setCurrentView('SUPPORT')}>Contact Finance Dept</Button>
              </div>
           </div>
        </div>
      </div>
    </div>
  );

  const renderSupport = () => (
    <div className="min-h-screen py-24 bg-white">
       <div className="container mx-auto px-6 max-w-4xl text-center">
          <h1 className="text-4xl font-display font-black text-rfe-text uppercase italic mb-12">Technical Support</h1>
          
          <div className="grid md:grid-cols-2 gap-8 text-left">
             <div className="bg-white border border-gray-200 p-8 shadow-sm">
                <Phone className="w-10 h-10 text-rfe-red mb-4" />
                <h3 className="font-bold uppercase text-xl mb-2">Phone Support</h3>
                <p className="text-gray-500 mb-4">Immediate assistance for urgent field issues.</p>
                <p className="font-mono text-lg font-bold mb-1">(260) 414-9691</p>
                <p className="text-xs text-gray-400">Mon-Fri: 7AM - 6PM CST</p>
             </div>

             <div className="bg-white border border-gray-200 p-8 shadow-sm">
                <Mail className="w-10 h-10 text-rfe-yellow mb-4" />
                <h3 className="font-bold uppercase text-xl mb-2">Email Ticket</h3>
                <p className="text-gray-500 mb-4">Send photos of the issue for detailed analysis.</p>
                <a href="mailto:spservicesgroupinc@gmail.com" className="font-mono text-lg font-bold text-rfe-red hover:underline">spservicesgroupinc@gmail.com</a>
                <p className="text-xs text-gray-400 mt-1">24hr Response Time</p>
             </div>
          </div>

          <div className="mt-12 bg-gray-50 p-8 border border-gray-200">
             <h3 className="font-bold uppercase text-xl mb-4">Manuals & Docs</h3>
             <div className="flex flex-wrap justify-center gap-4">
                <button className="flex items-center gap-2 bg-white px-4 py-2 border border-gray-300 font-bold text-sm hover:border-rfe-red hover:text-rfe-red transition-colors">
                   <FileText className="w-4 h-4"/> Pro-Force Manual
                </button>
                <button className="flex items-center gap-2 bg-white px-4 py-2 border border-gray-300 font-bold text-sm hover:border-rfe-red hover:text-rfe-red transition-colors">
                   <FileText className="w-4 h-4"/> R-10 Schematics
                </button>
                <button className="flex items-center gap-2 bg-white px-4 py-2 border border-gray-300 font-bold text-sm hover:border-rfe-red hover:text-rfe-red transition-colors">
                   <FileText className="w-4 h-4"/> Hose Heat Guide
                </button>
             </div>
          </div>
       </div>
    </div>
  );

  const renderLegal = (type: 'PRIVACY' | 'TERMS') => (
    <div className="min-h-screen py-24 bg-white">
       <div className="container mx-auto px-6 max-w-3xl">
          <div className="mb-8 border-b border-gray-200 pb-8">
             <h1 className="text-3xl font-display font-black text-rfe-text uppercase italic">
                {type === 'PRIVACY' ? 'Privacy Policy' : 'Terms of Service'}
             </h1>
             <p className="text-gray-500 text-sm mt-2">Last Updated: March 2024</p>
          </div>
          <div className="prose prose-red max-w-none text-gray-600">
             {type === 'PRIVACY' ? (
                <>
                   <p>At RFE Foam Equipment, we respect your privacy. This policy outlines how we collect, use, and protect your personal information.</p>
                   <h3>1. Information Collection</h3>
                   <p>We collect information necessary to process orders, including name, address, and payment details. We do not sell your data to third parties.</p>
                   <h3>2. Cookies</h3>
                   <p>We use cookies to improve your shopping experience and analyze site traffic. You can disable cookies in your browser settings.</p>
                   <h3>3. Data Security</h3>
                   <p>We implement industry-standard security measures to protect your data during transmission and storage.</p>
                </>
             ) : (
                <>
                   <p>By accessing the RFE Foam Equipment website, you agree to be bound by these Terms of Service.</p>
                   <h3>1. Equipment Use</h3>
                   <p>RFE equipment is for professional use only. We are not liable for damages resulting from improper operation or lack of training.</p>
                   <h3>2. Returns & Refunds</h3>
                   <p>Unopened items may be returned within 30 days. Custom rigs and used equipment are sold as-is.</p>
                   <h3>3. Warranty</h3>
                   <p>New equipment carries manufacturer warranties. RFE provides support but does not extend warranties beyond the manufacturer's terms.</p>
                </>
             )}
          </div>
       </div>
    </div>
  );

  const renderSubscription = () => (
    <div className="min-h-screen pt-12 pb-24">
      {/* Header */}
      <div className="bg-rfe-lightGray py-20 border-b border-gray-200">
        <div className="container mx-auto px-6 text-center">
          <span className="text-rfe-red font-bold tracking-[0.3em] uppercase mb-4 block animate-pulse">The RFE Advantage</span>
          <h1 className="text-5xl md:text-7xl font-display font-black text-rfe-text uppercase italic mb-8">
            The End Of <br /> Downtime
          </h1>
          <p className="text-xl text-rfe-muted max-w-2xl mx-auto mb-12">
            Every minute you spend cleaning a gun is a minute you aren't paid. Our subscription model puts a calibrated, test-fired gun in your hand instantly. Swap it out, box up the old one, and get back to the wall.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-6 -mt-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {/* Card 1 - Starter */}
          <div className="bg-white border border-gray-200 p-8 hover:border-rfe-red/50 transition-colors group relative overflow-hidden shadow-lg">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Hammer className="w-24 h-24 text-black" />
            </div>
            <h3 className="text-rfe-text font-display font-black text-3xl uppercase italic mb-2">Starter</h3>
            <div className="text-4xl font-black text-rfe-text mb-2">$289<span className="text-lg text-rfe-muted font-normal">/mo</span></div>
            <p className="text-xs text-rfe-muted mb-6 italic">*Requires $899 initial down payment</p>
            <ul className="space-y-4 mb-8 text-rfe-muted text-sm">
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> 1 Gun Swap / Month</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> Standard Shipping</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> Basic Support</li>
            </ul>
            <Button variant="outline" className="w-full !text-rfe-text !border-gray-300 hover:!border-rfe-red hover:!text-rfe-red" onClick={() => setCurrentView('SUB_STARTER')}>Choose Starter</Button>
          </div>

          {/* Card 2 - Featured - Keep Red Accent for impact */}
          <div className="bg-rfe-black text-white p-8 transform md:-translate-y-4 shadow-2xl relative overflow-hidden border-2 border-rfe-red">
            <div className="absolute top-0 right-0 bg-rfe-red text-white text-xs font-bold px-3 py-1">MOST POPULAR</div>
            <h3 className="text-white font-display font-black text-3xl uppercase italic mb-2">Growth</h3>
            <div className="text-4xl font-black text-white mb-2">$389<span className="text-lg text-gray-400 font-normal">/mo</span></div>
            <p className="text-xs text-gray-400 mb-6 italic">*Requires $1,199 initial down payment</p>
            <ul className="space-y-4 mb-8 text-gray-300 text-sm">
              <li className="flex gap-3"><CheckCircle className="text-rfe-yellow w-5 h-5" /> 3 Gun Swaps / Month</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-yellow w-5 h-5" /> Priority Shipping</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-yellow w-5 h-5" /> Phone Support</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-yellow w-5 h-5" /> 10% Parts Discount</li>
            </ul>
            <Button variant="accent" className="w-full" onClick={() => setCurrentView('SUB_GROWTH')}>Choose Growth</Button>
          </div>

          {/* Card 3 - Premium */}
          <div className="bg-white border border-gray-200 p-8 hover:border-rfe-red/50 transition-colors group relative overflow-hidden shadow-lg">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Shield className="w-24 h-24 text-black" />
            </div>
            <h3 className="text-rfe-text font-display font-black text-3xl uppercase italic mb-2">Premium</h3>
            <div className="text-4xl font-black text-rfe-text mb-2">$499<span className="text-lg text-rfe-muted font-normal">/mo</span></div>
            <p className="text-xs text-rfe-muted mb-6 italic">*Requires $1,400 initial down payment</p>
            <ul className="space-y-4 mb-8 text-rfe-muted text-sm">
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> Unlimited Swaps</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> Next Day Air Included</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> 24/7 Dedicated Tech</li>
              <li className="flex gap-3"><CheckCircle className="text-rfe-red w-5 h-5" /> 20% Parts Discount</li>
            </ul>
            <Button variant="outline" className="w-full !text-rfe-text !border-gray-300 hover:!border-rfe-red hover:!text-rfe-red" onClick={() => setCurrentView('SUB_PREMIUM')}>Choose Premium</Button>
          </div>
        </div>

        {/* NEW CUSTOM PLAN BANNER - Update for Light Theme */}
        <div className="relative bg-gradient-to-r from-gray-100 to-white border border-gray-200 p-8 md:p-12 overflow-hidden group hover:border-rfe-yellow/50 transition-all duration-500 shadow-xl">
           {/* Decorative Background */}
           <div className="absolute right-0 top-0 h-full w-1/2 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-20"></div>
           <div className="absolute right-0 bottom-0 p-4 opacity-5 transform translate-x-12 translate-y-12 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform duration-700">
             <Settings className="w-64 h-64 text-black" />
           </div>

           <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
             <div className="flex-1">
               <div className="flex items-center gap-3 mb-4">
                 <Briefcase className="text-rfe-red w-6 h-6" />
                 <span className="text-rfe-red font-bold uppercase tracking-widest text-sm">Enterprise Solutions</span>
               </div>
               <h3 className="text-3xl md:text-5xl font-display font-black text-rfe-text uppercase italic leading-none mb-4">
                 Build Your Own <br/> Fleet Plan
               </h3>
               <p className="text-rfe-muted text-lg max-w-xl">
                 Running more than 3 rigs? Need specific manufacturer configurations or custom service intervals? Build a tailored plan that scales with your contracts.
               </p>
               <ul className="flex flex-wrap gap-4 mt-6 text-sm font-bold text-rfe-text uppercase">
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-rfe-red"/> Volume Discounts</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-rfe-red"/> Multi-Location</li>
                  <li className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-rfe-red"/> Dedicated Account Manager</li>
               </ul>
             </div>
             
             <div className="shrink-0">
               <Button variant="primary" className="h-16 px-10 text-lg" onClick={() => setCurrentView('SUB_CUSTOM')} icon={<Sliders className="w-5 h-5" />}>
                 Configure Custom Plan
               </Button>
             </div>
           </div>
        </div>

      </div>
    </div>
  );

  return (
    <div className="bg-white min-h-screen flex flex-col font-sans text-rfe-text selection:bg-rfe-red selection:text-white">
      <Navbar 
        cartCount={cartItems.reduce((acc, item) => acc + item.quantity, 0)} 
        currentView={currentView}
        onNavigate={setCurrentView}
        onToggleCart={() => setIsCartOpen(true)}
      />
      
      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        items={cartItems} 
        onRemoveItem={removeFromCart}
        onCheckout={submitOrder}
      />

      <main className="flex-grow pt-20">
        {currentView === 'HOME' && renderHome()}
        {currentView === 'CATALOG' && renderCatalog()}
        {currentView === 'BLOG' && renderBlog()}
        {currentView === 'SOFTWARE' && renderSoftware()}
        {currentView === 'SERVICE' && renderService()}
        {currentView === 'ABOUT' && renderAbout()}
        {currentView === 'FINANCING' && renderFinancing()}
        {currentView === 'SUPPORT' && renderSupport()}
        {currentView === 'PRIVACY' && renderLegal('PRIVACY')}
        {currentView === 'TERMS' && renderLegal('TERMS')}
        {(currentView.startsWith('SUB_') || currentView === 'SUBSCRIPTION') && renderSubscription()}
      </main>

      <Footer onNavigate={setCurrentView} />

      {/* Notification Toast */}
      {notification && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 bg-rfe-black text-white px-6 py-3 rounded-sm shadow-2xl z-[100] flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 border-l-4 border-rfe-red">
          <CheckCircle className="w-5 h-5 text-rfe-red" />
          <span className="font-bold uppercase tracking-wide text-sm">{notification}</span>
        </div>
      )}

      {/* Subscription Modal Popup */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setIsSubModalOpen(false)} />
          <div className="bg-white max-w-lg w-full relative z-10 overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
            <button 
              onClick={() => setIsSubModalOpen(false)}
              className="absolute top-2 right-2 p-2 hover:bg-gray-100 rounded-full transition-colors z-20"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="bg-rfe-red p-6 text-white text-center relative overflow-hidden">
               <div className="absolute inset-0 bg-industrial-pattern opacity-10" />
               <Zap className="w-12 h-12 text-rfe-yellow mx-auto mb-4 relative z-10" />
               <h3 className="font-display font-black text-3xl uppercase italic relative z-10">Stop The Bleeding</h3>
            </div>
            <div className="p-8 text-center">
               <p className="text-lg text-rfe-muted mb-6">
                 Downtime is costing you thousands. Our new <strong>Gun Subscription Service</strong> eliminates the #1 cause of failure.
               </p>
               <Button variant="primary" className="w-full justify-center" onClick={() => { setCurrentView('SUBSCRIPTION'); setIsSubModalOpen(false); }}>
                 View Plans & Pricing
               </Button>
               <button onClick={() => setIsSubModalOpen(false)} className="mt-4 text-xs text-gray-400 hover:text-black underline">
                 No thanks, I like fixing guns.
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;