import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Package, LogOut, Plus, ArrowLeft } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { isProjectManager } from '@/lib/permissions';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { SERVICE_TAGS, SERVICE_TAG_KEYS } from '@/lib/serviceTags';
import ProductCard from '@/components/products/ProductCard';
import ProductFormDialog from '@/components/products/ProductFormDialog';
import ContractFormDialog from '@/components/products/ContractFormDialog';

export default function Products() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoadingAuth, logout } = useAuth();
  const [products, setProducts] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterTag, setFilterTag] = useState(null);

  const [editingProduct, setEditingProduct] = useState(null);
  const [productDialogOpen, setProductDialogOpen] = useState(false);

  const [editingContract, setEditingContract] = useState(null);
  const [contractProductId, setContractProductId] = useState(null);
  const [contractDialogOpen, setContractDialogOpen] = useState(false);

  const canManage = isProjectManager(user);

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      navigate('/connexion', { replace: true });
    }
  }, [isAuthenticated, isLoadingAuth, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const load = async () => {
      setLoading(true);
      const [pr, ct] = await Promise.all([
        base44.entities.Product.list('-updated_date', 500),
        base44.entities.ProductContract.list('-updated_date', 1000),
      ]);
      setProducts(pr);
      setContracts(ct);
      setLoading(false);
    };
    load();
  }, [isAuthenticated, user]);

  const contractsByProduct = useMemo(() => {
    const map = {};
    contracts.forEach((c) => {
      if (!c.product_id) return;
      (map[c.product_id] = map[c.product_id] || []).push(c);
    });
    return map;
  }, [contracts]);

  const filteredProducts = useMemo(() => {
    if (!filterTag) return products;
    return products.filter((p) => p.service_tag === filterTag);
  }, [products, filterTag]);

  const countByTag = useMemo(() => {
    return products.reduce((acc, p) => {
      acc[p.service_tag] = (acc[p.service_tag] || 0) + 1;
      return acc;
    }, {});
  }, [products]);

  // ---------- Product handlers ----------
  const handleProductSaved = (saved) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
  };

  const handleProductDelete = async (product) => {
    const linked = contractsByProduct[product.id] || [];
    if (linked.length > 0) {
      if (!confirm(`Supprimer "${product.name}" et ses ${linked.length} contrat(s) ?`)) return;
      await Promise.all(linked.map((c) => base44.entities.ProductContract.delete(c.id)));
      setContracts((prev) => prev.filter((c) => c.product_id !== product.id));
    } else {
      if (!confirm(`Supprimer le produit "${product.name}" ?`)) return;
    }
    await base44.entities.Product.delete(product.id);
    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    toast({ title: 'Produit supprimé' });
  };

  // ---------- Contract handlers ----------
  const openNewContract = (product) => {
    setEditingContract(null);
    setContractProductId(product.id);
    setContractDialogOpen(true);
  };

  const openEditContract = (contract) => {
    setEditingContract(contract);
    setContractProductId(contract.product_id);
    setContractDialogOpen(true);
  };

  const handleContractSaved = (saved) => {
    setContracts((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
  };

  const handleContractDelete = async (contract) => {
    if (!confirm(`Supprimer le contrat "${contract.name}" ?`)) return;
    await base44.entities.ProductContract.delete(contract.id);
    setContracts((prev) => prev.filter((c) => c.id !== contract.id));
    toast({ title: 'Contrat supprimé' });
  };

  if (isLoadingAuth || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-foreground/15 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 backdrop-blur bg-background/85">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-foreground">
              <Package className="w-4 h-4 text-primary" />
            </div>
            <div>
              <div className="text-lg font-semibold leading-tight text-foreground">
                Produits & Contrats
              </div>
              <div className="text-[11px] text-muted-foreground">
                {user?.full_name || user?.email}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => navigate('/tools')}
              variant="ghost"
              size="sm"
              className="gap-2 rounded-full text-foreground"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Outils
            </Button>
            <Button
              onClick={() => logout()}
              variant="ghost"
              size="sm"
              className="gap-2 rounded-full text-foreground"
            >
              <LogOut className="w-3.5 h-3.5" /> Se déconnecter
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground mb-2">
                Catalogue
              </div>
              <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Produits & Contrats
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {products.length} produit{products.length > 1 ? 's' : ''} · {contracts.length}{' '}
                contrat{contracts.length > 1 ? 's' : ''} disponibles
              </p>
            </div>

            {canManage && (
              <Button
                onClick={() => {
                  setEditingProduct(null);
                  setProductDialogOpen(true);
                }}
                className="gap-2 rounded-xl"
              >
                <Plus className="w-4 h-4" /> Nouveau produit
              </Button>
            )}
          </div>

          {/* Filtres par taxonomie */}
          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setFilterTag(null)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full transition border ${
                filterTag === null
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent text-muted-foreground border-border/60 hover:border-foreground/30'
              }`}
            >
              Tous ({products.length})
            </button>
            {SERVICE_TAG_KEYS.map((key) => {
              const cfg = SERVICE_TAGS[key];
              const active = filterTag === key;
              const count = countByTag[key] || 0;
              return (
                <button
                  key={key}
                  onClick={() => setFilterTag(active ? null : key)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-full transition border"
                  style={{
                    background: active ? cfg.bg : 'transparent',
                    color: active ? cfg.fg : 'rgba(0,0,0,0.55)',
                    borderColor: active ? cfg.ring : 'rgba(0,0,0,0.15)',
                  }}
                >
                  {cfg.label} ({count})
                </button>
              );
            })}
          </div>
        </motion.div>

        {products.length === 0 ? (
          <div className="rounded-2xl p-12 text-center border border-border/60 bg-card">
            <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center bg-background">
              <Package className="w-5 h-5 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-semibold mb-2 text-foreground">
              Aucun produit pour le moment
            </h3>
            <p className="text-sm max-w-md mx-auto text-muted-foreground">
              Créez votre premier produit (SEO, SEA, Data ou Dev) pour commencer à structurer votre
              catalogue de prestations et leurs contrats associés.
            </p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-2xl p-8 text-center text-muted-foreground">
            Aucun produit pour cette taxonomie.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                contracts={contractsByProduct[product.id] || []}
                onEdit={(p) => {
                  setEditingProduct(p);
                  setProductDialogOpen(true);
                }}
                onDelete={handleProductDelete}
                onAddContract={openNewContract}
                onEditContract={openEditContract}
                onDeleteContract={handleContractDelete}
              />
            ))}
          </div>
        )}
      </main>

      <ProductFormDialog
        open={productDialogOpen}
        onOpenChange={setProductDialogOpen}
        product={editingProduct}
        onSaved={handleProductSaved}
      />

      <ContractFormDialog
        open={contractDialogOpen}
        onOpenChange={setContractDialogOpen}
        contract={editingContract}
        productId={contractProductId}
        onSaved={handleContractSaved}
      />
    </div>
  );
}