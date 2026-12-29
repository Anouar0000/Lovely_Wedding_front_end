import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { sendEmailVerification } from "firebase/auth";
import {
  FiBookmark,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiCopy,
  FiDownload,
  FiEdit2,
  FiExternalLink,
  FiGift,
  FiHeart,
  FiHome,
  FiLogOut,
  FiMapPin,
  FiMessageCircle,
  FiPlus,
  FiSearch,
  FiSend,
  FiShare2,
  FiStar,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import { useAuth } from "../components/auth/AuthProvider";
import SiteHeader from "../components/navigation/SiteHeader";
import DigitalHomeFooter from "../components/home/DigitalHomeFooter";
import InviteLiveSidebar from "../components/espace/InviteLiveSidebar";
import QrShareModal from "../components/espace/QrShareModal";
import EditInviteDetailsModal from "../components/espace/EditInviteDetailsModal";
import { DIGITAL_CATALOG_PRODUCTS } from "../components/digital/DigitalCatalogCard";
import {
  listDigitalInvitesForClient,
  provisionClientInviteForOrder,
} from "../services/digitalInvites";
import { listOrdersByUser } from "../services/orders";
import { listRsvpForClientAccount } from "../services/rsvp";
import {
  DEFAULT_CLIENT_WORKSPACE,
  loadClientWorkspace,
  saveClientWorkspace,
} from "../services/clientWorkspace";
import { isAdminEmail } from "../services/users";
import { getDigitalInviteTemplate } from "../templates/digitalInviteTemplates";

const STARTER_GIFT_SHOWCASE = [
  {
    id: "starter-honeymoon",
    title: "Cagnotte Voyage de Noces",
    category: "Évasion",
    amountLabel: "Participation libre",
    description:
      "Aidez-nous à écrire nos premiers souvenirs de jeunes mariés sous le soleil méditerranéen.",
  },
  {
    id: "starter-dinner",
    title: "Dîner gastronomique à deux",
    category: "Expérience",
    amountLabel: "250 DT",
    description:
      "Une soirée romantique aux chandelles pour célébrer notre premier mois de mariage.",
  },
  {
    id: "starter-home",
    title: "Art de la table & Maison",
    category: "Souvenir",
    amountLabel: "180 DT",
    description:
      "Des pièces artisanales intemporelles pour accueillir nos proches autour de belles tablées.",
  },
];

function getOrigin() {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

function resolveTemplateIdFromOrderItem(item) {
  const raw = String(item?.meta?.template || item?.productId || "").toLowerCase();
  const matchedCatalog = DIGITAL_CATALOG_PRODUCTS.find(
    (entry) =>
      entry.id === raw ||
      raw.includes(entry.id) ||
      String(item?.title || "")
        .toLowerCase()
        .includes(entry.name.toLowerCase())
  );
  return matchedCatalog?.id || (getDigitalInviteTemplate(raw) ? raw : "majestic-white");
}

function groupOrderDigitalItems(order) {
  const digitalItems = (order?.items || []).filter(
    (item) => item.productType === "digital" || String(item.productId || "").startsWith("digital")
  );
  const groupedByTemplate = new Map();
  digitalItems.forEach((item) => {
    const templateId = resolveTemplateIdFromOrderItem(item);
    const group = groupedByTemplate.get(templateId) || {
      templateId,
      baseItem: null,
      addons: [],
      sectionIds: [],
      itemDetails: null,
    };
    const isAddon =
      item?.meta?.kind === "extra" || item?.meta?.kind === "section";
    if (!group.itemDetails && item?.meta?.invitationDetails) {
      group.itemDetails = item.meta.invitationDetails;
    }
    if (isAddon) {
      if (item.title) group.addons.push(item.title);
      if (item?.meta?.kind === "section" && item?.meta?.sectionId) {
        group.sectionIds.push(item.meta.sectionId);
      }
    } else if (!group.baseItem) {
      group.baseItem = item;
    }
    groupedByTemplate.set(templateId, group);
  });
  return Array.from(groupedByTemplate.values());
}

function orderMatchesInvite(invite, orderId, templateId) {
  if (invite.orderId) {
    return invite.orderId === orderId && (!invite.template || invite.template === templateId);
  }
  return invite.template === templateId;
}

function formatCreatedAt(value) {
  if (!value) return "À l'instant";
  try {
    const date =
      typeof value?.toDate === "function"
        ? value.toDate()
        : value?.seconds
          ? new Date(value.seconds * 1000)
          : new Date(value);
    if (Number.isNaN(date.getTime())) return "Récemment";
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Récemment";
  }
}

function getInitials(name) {
  const clean = String(name || "").trim();
  if (!clean) return "LW";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[parts.length - 1][0] || ""}`.toUpperCase();
}

function getFullGuestName(entry) {
  return [entry?.fullName, entry?.lastName].filter(Boolean).join(" ").trim() || "Invité";
}

function formatEventDateShort(dateStr) {
  if (!dateStr) return "";
  try {
    const d = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function normalizeLookup(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function ClientEspacePage() {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();

  const [invites, setInvites] = useState([]);
  const [orders, setOrders] = useState([]);
  const [rsvps, setRsvps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [provisionNotice, setProvisionNotice] = useState("");
  const [verifyInfo, setVerifyInfo] = useState("");
  const [verifyBusy, setVerifyBusy] = useState(false);

  const [selectedPurchaseId, setSelectedPurchaseId] = useState("");
  const [activeTab, setActiveTab] = useState("feed"); // feed | guests | messages | gifts
  const [feedFilter, setFeedFilter] = useState("all"); // all | attending | messages | gifts
  const [guestFilter, setGuestFilter] = useState("all"); // all | accepted | declined | sent | pending
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [shareModalPurchase, setShareModalPurchase] = useState(null);
  const [shareModalGuest, setShareModalGuest] = useState(null);
  const [editModalPurchase, setEditModalPurchase] = useState(null);

  const [workspace, setWorkspace] = useState(DEFAULT_CLIENT_WORKSPACE);
  const [workspaceSaving, setWorkspaceSaving] = useState(false);

  // Add guest checklist form
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestContact, setNewGuestContact] = useState("");
  const [newGuestChannel, setNewGuestChannel] = useState("WhatsApp");

  // Add custom gift form
  const [newGiftTitle, setNewGiftTitle] = useState("");
  const [newGiftCategory, setNewGiftCategory] = useState("Cagnotte");
  const [newGiftAmount, setNewGiftAmount] = useState("");
  const [newGiftDesc, setNewGiftDesc] = useState("");

  const needsEmailVerification =
    Boolean(location.state?.adminRequired) ||
    (isAdminEmail(user?.email) && user && !user.emailVerified);

  const loadData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setProvisionNotice("");
    try {
      const [initialInvites, clientOrders] = await Promise.all([
        listDigitalInvitesForClient(user),
        listOrdersByUser(user.uid).catch(() => []),
      ]);

      let mergedInvites = [...initialInvites];
      const missingTasks = [];

      clientOrders.forEach((order) => {
        if (order.status === "cancelled") return;
        // Orders from the new checkout: Essentiel is published by the server once paid,
        // Signature / Sur Mesure by the team. Neither uses the old provisioning below.
        if (order.flow) return;
        const groups = groupOrderDigitalItems(order);
        groups.forEach((group) => {
          const alreadyLinked = mergedInvites.some((inv) =>
            orderMatchesInvite(inv, order.id, group.templateId)
          );
          if (!alreadyLinked) {
            missingTasks.push({ order, group });
          }
        });
      });

      if (missingTasks.length > 0) {
        const provisioned = await Promise.allSettled(
          missingTasks.map(({ order, group }) =>
            provisionClientInviteForOrder({
              user,
              orderId: order.id,
              templateId: group.templateId,
              templateDefaults: getDigitalInviteTemplate(group.templateId)?.defaults || {},
              customerEmail: order.customer?.email || user.email || "",
              invitationDetails: order.invitationDetails || group.itemDetails || null,
              addons: group.addons,
              sectionIds: group.sectionIds,
              packLabel: group.baseItem?.title || "",
            })
          )
        );

        let hadPermissionError = false;
        provisioned.forEach((res) => {
          if (res.status === "fulfilled" && res.value) {
            const exists = mergedInvites.some((inv) => inv.id === res.value.id);
            if (!exists) mergedInvites = [res.value, ...mergedInvites];
          } else if (res.status === "rejected") {
            const code = String(res.reason?.code || res.reason?.message || "");
            if (code.includes("permission")) {
              hadPermissionError = true;
            }
          }
        });

        if (hadPermissionError) {
          setProvisionNotice(
            "Votre commande est détectée, mais la création automatique du lien personnel nécessite le déploiement des règles Firestore mises à jour (firebase deploy --only firestore:rules)."
          );
        }
      }

      const clientRsvps = await listRsvpForClientAccount(user, mergedInvites).catch(() => []);

      setInvites(mergedInvites);
      setOrders(clientOrders);
      setRsvps(clientRsvps);
    } catch {
      setError("Impossible de charger votre espace client pour le moment.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Unified list of client purchases (each digital invite + unmatched digital order gets its own link)
  const purchases = useMemo(() => {
    const origin = getOrigin();
    const list = [];

    invites.forEach((invite) => {
      const templateId = invite.template || "majestic-white";
      const templateMeta = getDigitalInviteTemplate(templateId);
      const slug = invite.slug || invite.id;
      const routePath = `/${slug}`;

      const invitePath =
        invite.status === "published"
          ? routePath
          : `/digital-invitation/${templateId}`;

      list.push({
        id: `invite:${invite.id}`,
        workspaceKey: `invite_${invite.id}`,
        kind: "invite",
        inviteId: invite.id,
        slug,
        templateId,
        templateLabel: templateMeta?.label || templateId,
        title: invite.coupleNames || invite.title || templateMeta?.label || slug,
        eventDate: invite.eventDate || "",
        eventTime: invite.time || invite.eventTime || "",
        venue: invite.venueName || invite.venue || invite.celebration1Title || "",
        city: invite.city || "",
        packLabel: invite.packLabel || "",
        addons: Array.isArray(invite.addons) ? invite.addons : [],
        isPublished: invite.status === "published",
        routePath: invitePath,
        shareUrl: origin ? `${origin}${invitePath}` : invitePath,
        inviteData: invite,
      });
    });

    orders.forEach((order) => {
      if (order.status === "cancelled") return;
      const groups = groupOrderDigitalItems(order);
      groups.forEach(({ templateId, baseItem, addons }) => {
        const alreadyLinked = invites.some((inv) =>
          orderMatchesInvite(inv, order.id, templateId)
        );
        if (alreadyLinked) return;

        const templateMeta = getDigitalInviteTemplate(templateId);
        const routePath = `/digital-invitation/${templateId}`;
        const displayTitle =
          baseItem?.title || templateMeta?.label || `Commande #${order.id.slice(0, 6)}`;

        list.push({
          id: `order:${order.id}:${templateId}`,
          workspaceKey: `order_${order.id}_${templateId}`,
          kind: "order",
          inviteId: "",
          orderId: order.id,
          slug: templateId,
          templateId,
          templateLabel: templateMeta?.label || displayTitle,
          title: displayTitle,
          addons,
          eventDate: "",
          venue: "",
          isPublished: false,
          routePath,
          shareUrl: origin ? `${origin}${routePath}` : routePath,
          inviteData: null,
        });
      });
    });

    return list;
  }, [invites, orders]);

  useEffect(() => {
    if (!purchases.length) {
      setSelectedPurchaseId("");
      return;
    }
    const exists = purchases.some((p) => p.id === selectedPurchaseId);
    if (!exists) {
      setSelectedPurchaseId(purchases[0].id);
    }
  }, [purchases, selectedPurchaseId]);

  const activePurchase = useMemo(
    () => purchases.find((p) => p.id === selectedPurchaseId) || purchases[0] || null,
    [purchases, selectedPurchaseId]
  );

  // Load persisted checklist/likes/pins/customGifts whenever active purchase changes
  useEffect(() => {
    let active = true;
    if (!user?.uid || !activePurchase?.workspaceKey) {
      setWorkspace(DEFAULT_CLIENT_WORKSPACE);
      return undefined;
    }

    loadClientWorkspace(user.uid, activePurchase.workspaceKey).then((data) => {
      if (active) setWorkspace(data);
    });

    return () => {
      active = false;
    };
  }, [user?.uid, activePurchase?.workspaceKey]);

  const persistWorkspace = useCallback(
    async (updater) => {
      if (!user?.uid || !activePurchase?.workspaceKey) return;
      setWorkspace((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        setWorkspaceSaving(true);
        saveClientWorkspace(user.uid, activePurchase.workspaceKey, next)
          .catch(() => {})
          .finally(() => setWorkspaceSaving(false));
        return next;
      });
    },
    [user?.uid, activePurchase?.workspaceKey]
  );

  // Filter RSVPs & guestbook posts belonging to the selected purchase
  const activePosts = useMemo(() => {
    if (!activePurchase) return [];
    const matching = rsvps.filter((item) => {
      if (activePurchase.inviteId && item.inviteId === activePurchase.inviteId) return true;
      if (activePurchase.slug && item.inviteSlug === activePurchase.slug) return true;
      // Fallback when the client only has 1 purchase and legacy docs match owner/email
      if (purchases.length === 1) return true;
      return false;
    });

    const pinnedSet = new Set(workspace.pinnedPostIds || []);
    return [...matching].sort((a, b) => {
      const pinDiff = Number(pinnedSet.has(b.id)) - Number(pinnedSet.has(a.id));
      if (pinDiff !== 0) return pinDiff;
      const tA = a.createdAt?.seconds ? a.createdAt.seconds : 0;
      const tB = b.createdAt?.seconds ? b.createdAt.seconds : 0;
      return tB - tA;
    });
  }, [activePurchase, purchases.length, rsvps, workspace.pinnedPostIds]);

  const stats = useMemo(() => {
    const rsvpEntries = activePosts.filter((item) => item.entryType !== "message");
    const attending = rsvpEntries.filter((item) => item.attending !== false);
    const declined = rsvpEntries.filter((item) => item.attending === false);
    const confirmedGuests = attending.reduce(
      (sum, item) => sum + (Number(item.guestCount) || 1),
      0
    );
    const messagesCount = activePosts.filter(
      (item) => String(item.message || "").trim().length > 0
    ).length;
    const sentList = workspace.sentGuests || [];
    const sentDoneCount = sentList.filter((g) => g.sent).length;

    return {
      confirmedGuests,
      acceptedCount: attending.length,
      declinedCount: declined.length,
      messagesCount,
      sentDoneCount,
      sentTotalCount: sentList.length,
    };
  }, [activePosts, workspace.sentGuests]);

  const repliedLookup = useMemo(() => {
    const byName = new Map();
    const byEmail = new Map();
    activePosts.forEach((post) => {
      const nameKey = normalizeLookup(getFullGuestName(post));
      const emailKey = normalizeLookup(post.email);
      if (nameKey) byName.set(nameKey, post);
      if (emailKey) byEmail.set(emailKey, post);
    });
    return { byName, byEmail };
  }, [activePosts]);

  const filteredFeedPosts = useMemo(() => {
    const q = normalizeLookup(searchQuery);
    return activePosts.filter((item) => {
      if (feedFilter === "attending" && (item.entryType === "message" || item.attending === false)) {
        return false;
      }
      if (feedFilter === "messages" && !String(item.message || "").trim()) {
        return false;
      }
      if (feedFilter === "gifts" && !String(item.gift || "").trim()) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeLookup(
        `${getFullGuestName(item)} ${item.email || ""} ${item.message || ""} ${item.gift || ""}`
      );
      return haystack.includes(q);
    });
  }, [activePosts, feedFilter, searchQuery]);

  const filteredSentGuests = useMemo(() => {
    const q = normalizeLookup(searchQuery);
    const list = workspace.sentGuests || [];
    return list.filter((guest) => {
      if (guestFilter === "sent" && !guest.sent) return false;
      if (guestFilter === "pending" && guest.sent) return false;
      if (!q) return true;
      return normalizeLookup(`${guest.name} ${guest.contact} ${guest.channel}`).includes(q);
    });
  }, [workspace.sentGuests, guestFilter, searchQuery]);

  const filteredRsvpDirectory = useMemo(() => {
    const q = normalizeLookup(searchQuery);
    return activePosts.filter((item) => {
      if (item.entryType === "message") return false;
      if (guestFilter === "accepted" && item.attending === false) return false;
      if (guestFilter === "declined" && item.attending !== false) return false;
      if (guestFilter === "sent" || guestFilter === "pending") return false;
      if (!q) return true;
      return normalizeLookup(`${getFullGuestName(item)} ${item.email || ""} ${item.phone || ""}`).includes(q);
    });
  }, [activePosts, guestFilter, searchQuery]);

  const messagePosts = useMemo(() => {
    const q = normalizeLookup(searchQuery);
    return activePosts.filter((item) => {
      if (!String(item.message || "").trim()) return false;
      if (!q) return true;
      return normalizeLookup(`${getFullGuestName(item)} ${item.message}`).includes(q);
    });
  }, [activePosts, searchQuery]);

  const guestSubmittedGifts = useMemo(
    () => activePosts.filter((item) => String(item.gift || "").trim().length > 0),
    [activePosts]
  );

  const openShareModal = (purchase, guest = null) => {
    setShareModalGuest(guest);
    setShareModalPurchase(purchase);
  };

  const handleCopyPurchaseLink = async (purchase) => {
    if (!purchase?.shareUrl) return;
    try {
      await navigator.clipboard.writeText(purchase.shareUrl);
      setCopiedId(purchase.id);
      window.setTimeout(() => setCopiedId(""), 2200);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const togglePostLike = (postId) => {
    persistWorkspace((prev) => {
      const current = prev.likedPostIds || [];
      const exists = current.includes(postId);
      return {
        ...prev,
        likedPostIds: exists ? current.filter((id) => id !== postId) : [...current, postId],
      };
    });
  };

  const togglePostPin = (postId) => {
    persistWorkspace((prev) => {
      const current = prev.pinnedPostIds || [];
      const exists = current.includes(postId);
      return {
        ...prev,
        pinnedPostIds: exists ? current.filter((id) => id !== postId) : [...current, postId],
      };
    });
  };

  const handleAddChecklistGuest = (e) => {
    e.preventDefault();
    const cleanName = newGuestName.trim();
    if (!cleanName) return;
    const newEntry = {
      id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      contact: newGuestContact.trim(),
      channel: newGuestChannel,
      sent: false,
      addedAt: new Date().toISOString(),
    };
    persistWorkspace((prev) => ({
      ...prev,
      sentGuests: [newEntry, ...(prev.sentGuests || [])],
    }));
    setNewGuestName("");
    setNewGuestContact("");
  };

  const toggleGuestSent = (guestId) => {
    persistWorkspace((prev) => ({
      ...prev,
      sentGuests: (prev.sentGuests || []).map((g) =>
        g.id === guestId ? { ...g, sent: !g.sent } : g
      ),
    }));
  };

  const markGuestSent = (guestId) => {
    persistWorkspace((prev) => ({
      ...prev,
      sentGuests: (prev.sentGuests || []).map((g) =>
        g.id === guestId ? { ...g, sent: true } : g
      ),
    }));
  };

  const removeChecklistGuest = (guestId) => {
    persistWorkspace((prev) => ({
      ...prev,
      sentGuests: (prev.sentGuests || []).filter((g) => g.id !== guestId),
    }));
  };

  const handleAddCustomGift = (e) => {
    e.preventDefault();
    const cleanTitle = newGiftTitle.trim();
    if (!cleanTitle) return;
    const nextGift = {
      id: `gift_${Date.now()}`,
      title: cleanTitle,
      category: newGiftCategory.trim() || "Cadeau",
      amountLabel: newGiftAmount.trim() || "Libre",
      description: newGiftDesc.trim(),
      claimed: false,
    };
    persistWorkspace((prev) => ({
      ...prev,
      customGifts: [nextGift, ...(prev.customGifts || [])],
    }));
    setNewGiftTitle("");
    setNewGiftAmount("");
    setNewGiftDesc("");
  };

  const toggleCustomGiftClaimed = (giftId) => {
    persistWorkspace((prev) => ({
      ...prev,
      customGifts: (prev.customGifts || []).map((item) =>
        item.id === giftId ? { ...item, claimed: !item.claimed } : item
      ),
    }));
  };

  const removeCustomGift = (giftId) => {
    persistWorkspace((prev) => ({
      ...prev,
      customGifts: (prev.customGifts || []).filter((item) => item.id !== giftId),
    }));
  };

  const handleExportCsv = () => {
    const rows = [
      ["Nom", "Statut", "Invites", "Email", "Telephone", "Message", "Cadeau", "Date"],
      ...activePosts.map((item) => [
        getFullGuestName(item),
        item.entryType === "message"
          ? "Message"
          : item.attending === false
            ? "Decline"
            : "Accepte",
        item.entryType === "message" ? "" : String(item.guestCount || 1),
        item.email || "",
        item.phone || "",
        String(item.message || "").replace(/\s+/g, " "),
        String(item.gift || ""),
        formatCreatedAt(item.createdAt),
      ]),
    ];

    const csvContent = rows
      .map((row) =>
        row.map((cell) => `"${String(cell || "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `invites-${activePurchase?.slug || "lovely-wedding"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#F7F2EC] font-glacial text-[#4B4242]">
      <SiteHeader />

      <main className="mx-auto w-full flex-1 px-4 py-8 sm:px-6 lg:px-12 lg:py-10 xl:px-[160px]">
        {/* Top bar */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E7DCD0] pb-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#A97C72]">
              Espace Client · Social Event Hub
            </p>
            <h1 className="mt-1.5 font-lora text-3xl font-medium tracking-tight text-[#4B4242] sm:text-4xl">
              {activePurchase?.title || "Votre célébration"}
            </h1>
            <p className="mt-1.5 text-sm text-[#756966]">
              Connecté avec <span className="font-semibold text-[#4B4242]">{user?.email}</span>
              {workspaceSaving ? " · Enregistrement..." : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-white px-4 py-2 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
            >
              <FiHome size={14} /> Accueil
            </Link>
            {isAdmin ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-white px-4 py-2 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
              >
                Dashboard Admin
              </Link>
            ) : null}
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4B4242] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#322C2A]"
            >
              <FiLogOut size={13} /> Déconnexion
            </button>
          </div>
        </header>

        {/* Preserved Admin Verification Banner */}
        {needsEmailVerification ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
            <p className="font-semibold">
              Votre compte admin ({user?.email}) nécessite une vérification email avant
              d&apos;accéder au dashboard.
            </p>
            <p className="mt-1 font-normal text-amber-800/90">
              Ouvrez le lien reçu par email, puis cliquez sur « J&apos;ai vérifié ».
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={verifyBusy}
                className="rounded-full bg-amber-900 px-4 py-2 text-xs font-bold uppercase text-white disabled:opacity-60"
                onClick={async () => {
                  if (!user) return;
                  setVerifyBusy(true);
                  setVerifyInfo("");
                  setError("");
                  try {
                    await sendEmailVerification(user);
                    setVerifyInfo("Email de vérification renvoyé. Vérifiez aussi les spams.");
                  } catch {
                    setError("Impossible d'envoyer l'email. Réessayez dans quelques minutes.");
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
              >
                Renvoyer l&apos;email
              </button>
              <button
                type="button"
                disabled={verifyBusy}
                className="rounded-full border border-amber-900/40 bg-white px-4 py-2 text-xs font-bold uppercase text-amber-900 disabled:opacity-60"
                onClick={async () => {
                  if (!user) return;
                  setVerifyBusy(true);
                  setError("");
                  try {
                    await user.reload();
                    await user.getIdToken(true);
                    if (user.emailVerified && isAdminEmail(user.email)) {
                      window.location.assign("/dashboard");
                      return;
                    }
                    setVerifyInfo(
                      "Email pas encore vérifié. Cliquez le lien dans votre boîte mail, puis réessayez."
                    );
                  } catch {
                    setError("Impossible de rafraîchir le statut. Reconnectez-vous.");
                  } finally {
                    setVerifyBusy(false);
                  }
                }}
              >
                J&apos;ai vérifié
              </button>
            </div>
            {verifyInfo ? <p className="mt-2 font-semibold">{verifyInfo}</p> : null}
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm font-semibold text-rose-700">
            {error}
          </div>
        ) : null}

        {provisionNotice ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs leading-5 text-amber-900">
            {provisionNotice}
          </div>
        ) : null}

        {loading ? (
          <div className="mt-10 rounded-3xl border border-[#EAE0D5] bg-white px-6 py-16 text-center shadow-sm">
            <p className="font-lora text-lg text-[#4B4242]">
              Préparation de votre espace social &amp; invités...
            </p>
          </div>
        ) : purchases.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-[#EAE0D5] bg-white px-6 py-16 text-center shadow-sm">
            <FiUsers className="mx-auto text-3xl text-[#A97C72]" />
            <h2 className="mt-4 font-lora text-2xl text-[#4B4242]">
              Aucune invitation associée pour le moment
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#756966]">
              Dès qu&apos;une e-invitation est créée ou reliée à votre adresse email, votre lien
              personnel, le fil social de vos invités et vos QR codes apparaîtront ici.
            </p>
            <Link
              to="/invitations-digital"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#A97C72] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition hover:bg-[#8E6258]"
            >
              Découvrir nos modèles
            </Link>
          </div>
        ) : (
          <>
            {/* Per-Purchase Switcher + Each Purchase's Own Link Bar */}
            <section className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8E7D78]">
                  Vos achats &amp; liens personnels ({purchases.length})
                </p>
                <Link
                  to="/invitations-digital"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#A97C72] transition hover:text-[#8E6258]"
                >
                  <FiPlus size={13} /> Nouvelle invitation
                </Link>
              </div>

              <div
                className={`mt-3 grid gap-3.5 ${
                  purchases.length === 1
                    ? "grid-cols-1"
                    : purchases.length === 2
                      ? "grid-cols-1 md:grid-cols-2"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {purchases.map((purchase) => {
                  const isActive = activePurchase?.id === purchase.id;
                  const isCopied = copiedId === purchase.id;
                  const isHeroSingle = purchases.length === 1;
                  const formattedDate = formatEventDateShort(purchase.eventDate);
                  const placeSummary = [purchase.venue, purchase.city]
                    .filter(Boolean)
                    .join(", ");

                  return (
                    <div
                      key={purchase.id}
                      onClick={() => setSelectedPurchaseId(purchase.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedPurchaseId(purchase.id);
                        }
                      }}
                      className={`cursor-pointer rounded-3xl border text-left transition ${
                        isHeroSingle ? "p-5 sm:p-6" : "p-4 sm:p-5"
                      } ${
                        isActive
                          ? "border-[#C99F95] bg-white shadow-[0_14px_34px_-22px_rgba(169,124,114,0.45)]"
                          : "border-[#E6D9CB] bg-[#FCF9F6] hover:border-[#CBB6A7] hover:bg-white"
                      }`}
                    >
                      <div
                        className={
                          isHeroSingle
                            ? "flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
                            : "flex flex-col"
                        }
                      >
                        {/* Left Info Block */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-block rounded-full bg-[#F5ECE5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A6D63]">
                                {purchase.templateLabel}
                              </span>
                              {purchase.packLabel ? (
                                <span className="rounded-full bg-[#FAF6F1] px-2.5 py-0.5 text-[10px] font-medium text-[#8E7D78]">
                                  {purchase.packLabel}
                                </span>
                              ) : null}
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                purchase.isPublished
                                  ? "bg-[#EBF4EE] text-[#2F6A47]"
                                  : "bg-[#FBF3E4] text-[#8D6424]"
                              }`}
                            >
                              {purchase.isPublished ? "En ligne" : "En préparation"}
                            </span>
                          </div>

                          <h2
                            className={`mt-2 truncate font-lora font-medium text-[#4B4242] ${
                              isHeroSingle ? "text-2xl sm:text-[28px] sm:leading-tight" : "text-lg"
                            }`}
                          >
                            {purchase.title}
                          </h2>

                          {formattedDate || placeSummary ? (
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#756966]">
                              {formattedDate ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <FiCalendar size={12} className="text-[#A97C72]" />
                                  {formattedDate}
                                  {purchase.eventTime ? ` · ${purchase.eventTime}` : ""}
                                </span>
                              ) : null}
                              {placeSummary ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <FiMapPin size={12} className="text-[#A97C72]" />
                                  {placeSummary}
                                </span>
                              ) : null}
                            </div>
                          ) : null}

                          {purchase.addons?.length ? (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              {purchase.addons.map((addon) => (
                                <span
                                  key={addon}
                                  className="rounded-full border border-[#EFE6DC] bg-[#FAF6F1] px-2.5 py-0.5 text-[10px] font-medium text-[#756966]"
                                >
                                  + {addon}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        {/* Right Share & Link Box */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={
                            isHeroSingle
                              ? "w-full shrink-0 rounded-2xl border border-[#EFE6DC] bg-[#FAF6F1] p-3.5 lg:w-[470px]"
                              : "mt-3"
                          }
                        >
                          {isHeroSingle ? (
                            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
                              Votre lien d&apos;invitation personnel
                            </p>
                          ) : null}

                          <p
                            className={`truncate rounded-xl px-3 py-2 text-[11px] font-medium text-[#4B4242] ${
                              isHeroSingle
                                ? "border border-[#E6D9CB] bg-white"
                                : "bg-[#F7F2EC] text-[#6B5D59]"
                            }`}
                          >
                            {purchase.shareUrl}
                          </p>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyPurchaseLink(purchase)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
                            >
                              {isCopied ? <FiCheck size={12} /> : <FiCopy size={12} />}
                              {isCopied ? "Copié ✓" : "Copier lien"}
                            </button>
                            <button
                              type="button"
                              onClick={() => openShareModal(purchase)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#A97C72] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#8E6258]"
                            >
                              <FiShare2 size={12} /> Partager / QR
                            </button>
                            <a
                              href={purchase.routePath}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4B4242] transition hover:bg-[#F7F2EC]"
                              title="Ouvrir l'invitation"
                            >
                              <FiExternalLink size={12} /> Ouvrir
                            </a>
                            {purchase.inviteData ? (
                              <button
                                type="button"
                                onClick={() => setEditModalPurchase(purchase)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
                                title="Modifier les mariés et le lien"
                              >
                                <FiEdit2 size={12} /> Modifier
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* KPI Strip */}
            <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
                  Invités confirmés
                </p>
                <p className="mt-1.5 font-lora text-3xl font-medium text-[#4B4242]">
                  {stats.confirmedGuests}
                </p>
                <p className="mt-1 text-xs text-[#2F6A47]">
                  {stats.acceptedCount} réponse{stats.acceptedCount > 1 ? "s" : ""} positive
                  {stats.acceptedCount > 1 ? "s" : ""}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
                  Envois suivis
                </p>
                <p className="mt-1.5 font-lora text-3xl font-medium text-[#4B4242]">
                  {stats.sentDoneCount}
                  <span className="text-base text-[#8E7D78]">/{stats.sentTotalCount}</span>
                </p>
                <p className="mt-1 text-xs text-[#756966]">Invitations cochées envoyées</p>
              </div>

              <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
                  Mots des invités
                </p>
                <p className="mt-1.5 font-lora text-3xl font-medium text-[#4B4242]">
                  {stats.messagesCount}
                </p>
                <p className="mt-1 text-xs text-[#A97C72]">Publiés dans le fil</p>
              </div>

              <div className="rounded-2xl border border-[#EAE0D5] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8E7D78]">
                  Déclinés
                </p>
                <p className="mt-1.5 font-lora text-3xl font-medium text-[#4B4242]">
                  {stats.declinedCount}
                </p>
                <p className="mt-1 text-xs text-[#756966]">Réponses négatives</p>
              </div>
            </section>

            {/* Two-Column Social Workspace + Live Invite Sidebar */}
            <div className="mt-7 grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_336px]">
              {/* Main Left Social Column */}
              <div className="min-w-0 space-y-5">
                {/* Social Workspace Navigation + Search */}
                <div className="rounded-3xl border border-[#EAE0D5] bg-white p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "feed", label: "Fil Social", icon: FiStar },
                        { id: "guests", label: "Invités & Envois", icon: FiUsers },
                        { id: "messages", label: `Messages (${stats.messagesCount})`, icon: FiMessageCircle },
                        { id: "gifts", label: "Vitrine Cadeaux", icon: FiGift },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                              active
                                ? "bg-[#A97C72] text-white shadow-sm"
                                : "bg-[#FAF6F1] text-[#5F5350] hover:bg-[#EFE6DC]"
                            }`}
                          >
                            <Icon size={13} />
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full sm:w-56">
                      <FiSearch
                        size={14}
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E7D78]"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Rechercher un invité..."
                        className="w-full rounded-full border border-[#E4D7CA] bg-[#FCF9F6] py-2 pl-9 pr-3.5 text-xs text-[#4B4242] placeholder:text-[#9E8E89] focus:border-[#A97C72] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* TAB 1: SOCIAL FEED */}
                {activeTab === "feed" ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: "all", label: "Tout le fil" },
                          { id: "attending", label: "Confirmés" },
                          { id: "messages", label: "Avec message" },
                          { id: "gifts", label: "Cadeaux" },
                        ].map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setFeedFilter(chip.id)}
                            className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition ${
                              feedFilter === chip.id
                                ? "bg-[#4B4242] text-white"
                                : "border border-[#E4D7CA] bg-white text-[#6B5D59] hover:border-[#A97C72]"
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>

                      {activePurchase?.inviteId ? (
                        <Link
                          to={`/espace-client/invitations/${activePurchase.inviteId}/rsvp`}
                          className="text-xs font-semibold text-[#A97C72] underline-offset-4 hover:underline"
                        >
                          Vue tableau classique →
                        </Link>
                      ) : null}
                    </div>

                    {filteredFeedPosts.length === 0 ? (
                      <div className="rounded-3xl border border-[#EAE0D5] bg-white px-6 py-12 text-center">
                        <FiStar className="mx-auto text-2xl text-[#A97C72]" />
                        <h3 className="mt-3 font-lora text-xl text-[#4B4242]">
                          Le fil social attend ses premiers invités
                        </h3>
                        <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-[#756966]">
                          Partagez votre lien unique : chaque confirmation RSVP et chaque mot doux
                          écrit depuis l&apos;e-invitation s&apos;affichera ici comme une publication.
                        </p>
                        <button
                          type="button"
                          onClick={() => openShareModal(activePurchase)}
                          className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#A97C72] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8E6258]"
                        >
                          <FiShare2 size={13} /> Partager mon invitation
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {filteredFeedPosts.map((post) => {
                          const guestFullName = getFullGuestName(post);
                          const isMessageOnly = post.entryType === "message";
                          const isAccepted = post.attending !== false;
                          const isLiked = (workspace.likedPostIds || []).includes(post.id);
                          const isPinned = (workspace.pinnedPostIds || []).includes(post.id);

                          return (
                            <article
                              key={post.id}
                              className={`rounded-3xl border bg-white p-5 transition ${
                                isPinned
                                  ? "border-[#C99F95] shadow-[0_14px_34px_-22px_rgba(169,124,114,0.45)]"
                                  : "border-[#EAE0D5] shadow-[0_10px_28px_-22px_rgba(75,66,66,0.2)]"
                              }`}
                            >
                              {/* Post Header */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5EAE2] font-lora text-sm font-semibold text-[#98685E]">
                                    {getInitials(guestFullName)}
                                  </div>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <h3 className="text-sm font-bold text-[#4B4242]">
                                        {guestFullName}
                                      </h3>
                                      {isPinned ? (
                                        <span className="rounded-full bg-[#FBF1EE] px-2 py-0.5 text-[10px] font-semibold text-[#A97C72]">
                                          Épinglé
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-[#8E7D78]">
                                      {formatCreatedAt(post.createdAt)}
                                      {post.email ? ` · ${post.email}` : ""}
                                    </p>
                                  </div>
                                </div>

                                <span
                                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                                    isMessageOnly
                                      ? "bg-[#F5ECE5] text-[#9A6D63]"
                                      : isAccepted
                                        ? "bg-[#EBF4EE] text-[#2F6A47]"
                                        : "bg-[#FCECEC] text-[#A23E3E]"
                                  }`}
                                >
                                  {isMessageOnly
                                    ? "Mot doux"
                                    : isAccepted
                                      ? `Accepté · ${Number(post.guestCount) || 1} pers.`
                                      : "Décliné"}
                                </span>
                              </div>

                              {/* Post Body */}
                              {post.message ? (
                                <blockquote className="mt-4 rounded-2xl bg-[#FAF6F1] px-4 py-3.5 font-lora text-[15px] italic leading-6 text-[#4B4242]">
                                  &laquo; {post.message} &raquo;
                                </blockquote>
                              ) : (
                                <p className="mt-3.5 text-sm text-[#6B5D59]">
                                  {isAccepted
                                    ? `A confirmé sa présence avec joie pour ${Number(post.guestCount) || 1} personne${Number(post.guestCount) > 1 ? "s" : ""}.`
                                    : "Ne pourra malheureusement pas être présent(e) le jour J."}
                                </p>
                              )}

                              {post.gift ? (
                                <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#EAE0D5] bg-[#FDFBF9] px-3 py-1 text-xs font-medium text-[#7C5A52]">
                                  <FiGift size={12} /> Cadeau mentionné : {post.gift}
                                </div>
                              ) : null}

                              {/* Social Reaction Bar */}
                              <div className="mt-4 flex items-center justify-between border-t border-[#F3ECE4] pt-3">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => togglePostLike(post.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                      isLiked
                                        ? "bg-[#FCECEC] text-[#B94A4A]"
                                        : "bg-[#FAF6F1] text-[#6B5D59] hover:bg-[#F1E6DC]"
                                    }`}
                                  >
                                    <FiHeart size={13} className={isLiked ? "fill-current" : ""} />
                                    {isLiked ? "Aimé par vous" : "Coup de cœur"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => togglePostPin(post.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                      isPinned
                                        ? "bg-[#F5ECE5] text-[#A97C72]"
                                        : "bg-[#FAF6F1] text-[#6B5D59] hover:bg-[#F1E6DC]"
                                    }`}
                                  >
                                    <FiBookmark size={13} />
                                    {isPinned ? "Épinglé" : "Épingler"}
                                  </button>
                                </div>

                                {post.phone ? (
                                  <span className="text-[11px] text-[#8E7D78]">{post.phone}</span>
                                ) : null}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}

                {/* TAB 2: GUEST LIST & SENT-INVITATION CHECKLIST */}
                {activeTab === "guests" ? (
                  <div className="space-y-5">
                    {/* Add invitee & track sent invitations */}
                    <section className="rounded-3xl border border-[#EAE0D5] bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A97C72]">
                            Suivi des envois
                          </p>
                          <h3 className="mt-0.5 font-lora text-xl text-[#4B4242]">
                            À qui avez-vous envoyé l&apos;invitation ?
                          </h3>
                          <p className="mt-1 text-xs text-[#756966]">
                            Ajoutez vos proches, envoyez-leur votre lien en 1 clic et cochez
                            ceux qui ont bien reçu l&apos;invitation.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleExportCsv}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-[#FAF6F1] px-3.5 py-2 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72]"
                        >
                          <FiDownload size={13} /> Exporter CSV
                        </button>
                      </div>

                      <form
                        onSubmit={handleAddChecklistGuest}
                        className="mt-4 grid gap-2.5 sm:grid-cols-[1.2fr_1fr_auto_auto]"
                      >
                        <input
                          type="text"
                          value={newGuestName}
                          onChange={(e) => setNewGuestName(e.target.value)}
                          placeholder="Nom de l'invité (ex: Famille Ben Ali)"
                          className="rounded-xl border border-[#E4D7CA] bg-[#FCF9F6] px-3.5 py-2.5 text-xs text-[#4B4242] placeholder:text-[#9E8E89] focus:border-[#A97C72] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={newGuestContact}
                          onChange={(e) => setNewGuestContact(e.target.value)}
                          placeholder="Téléphone ou email (optionnel)"
                          className="rounded-xl border border-[#E4D7CA] bg-[#FCF9F6] px-3.5 py-2.5 text-xs text-[#4B4242] placeholder:text-[#9E8E89] focus:border-[#A97C72] focus:outline-none"
                        />
                        <select
                          value={newGuestChannel}
                          onChange={(e) => setNewGuestChannel(e.target.value)}
                          className="rounded-xl border border-[#E4D7CA] bg-[#FCF9F6] px-3 py-2.5 text-xs text-[#4B4242] focus:border-[#A97C72] focus:outline-none"
                        >
                          <option value="Messenger">Messenger</option>
                          <option value="Instagram">Instagram</option>
                          <option value="WhatsApp">WhatsApp</option>
                          <option value="Email">Email</option>
                          <option value="SMS">SMS</option>
                          <option value="Main propre">En main propre</option>
                        </select>
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#A97C72] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8E6258]"
                        >
                          <FiPlus size={14} /> Ajouter
                        </button>
                      </form>

                      {/* Filter chips */}
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {[
                          { id: "all", label: "Tout voir" },
                          { id: "sent", label: "Déjà envoyés" },
                          { id: "pending", label: "À envoyer" },
                          { id: "accepted", label: "RSVP Acceptés" },
                          { id: "declined", label: "RSVP Déclinés" },
                        ].map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setGuestFilter(chip.id)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                              guestFilter === chip.id
                                ? "bg-[#4B4242] text-white"
                                : "border border-[#E4D7CA] bg-white text-[#6B5D59] hover:border-[#A97C72]"
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>

                      {/* Sent checklist rows */}
                      {filteredSentGuests.length > 0 ? (
                        <div className="mt-4 divide-y divide-[#F3ECE4] rounded-2xl border border-[#EFE6DC]">
                          {filteredSentGuests.map((guest) => {
                            const matchedRsvp =
                              repliedLookup.byName.get(normalizeLookup(guest.name)) ||
                              (guest.contact
                                ? repliedLookup.byEmail.get(normalizeLookup(guest.contact))
                                : null);

                            return (
                              <div
                                key={guest.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                              >
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleGuestSent(guest.id)}
                                    aria-label={`Marquer ${guest.name} comme envoyé`}
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition ${
                                      guest.sent
                                        ? "border-[#2F6A47] bg-[#2F6A47] text-white"
                                        : "border-[#D4C3B4] bg-white text-transparent hover:border-[#A97C72]"
                                    }`}
                                  >
                                    <FiCheck size={13} />
                                  </button>
                                  <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <p
                                        className={`text-sm font-semibold ${
                                          guest.sent ? "text-[#4B4242]" : "text-[#4B4242]"
                                        }`}
                                      >
                                        {guest.name}
                                      </p>
                                      <span className="rounded-full bg-[#FAF6F1] px-2 py-0.5 text-[10px] font-semibold text-[#8E7D78]">
                                        {guest.channel}
                                      </span>
                                      {guest.sent ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF4EE] px-2 py-0.5 text-[10px] font-semibold text-[#2F6A47]">
                                          <FiCheckCircle size={10} /> Envoyé
                                        </span>
                                      ) : (
                                        <span className="rounded-full bg-[#FBF3E4] px-2 py-0.5 text-[10px] font-semibold text-[#8D6424]">
                                          À envoyer
                                        </span>
                                      )}
                                      {matchedRsvp ? (
                                        <span className="rounded-full bg-[#F5ECE5] px-2 py-0.5 text-[10px] font-semibold text-[#9A6D63]">
                                          A répondu ({matchedRsvp.attending !== false ? "Oui" : "Non"})
                                        </span>
                                      ) : null}
                                    </div>
                                    {guest.contact ? (
                                      <p className="text-[11px] text-[#8E7D78]">{guest.contact}</p>
                                    ) : null}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openShareModal(activePurchase, guest)}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-white px-3.5 py-1 text-[11px] font-semibold text-[#4B4242] transition hover:border-[#A97C72] hover:text-[#A97C72]"
                                  >
                                    <FiSend size={11} /> Envoyer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeChecklistGuest(guest.id)}
                                    aria-label={`Supprimer ${guest.name}`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#9E8E89] transition hover:bg-rose-50 hover:text-rose-700"
                                  >
                                    <FiTrash2 size={13} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-4 rounded-2xl bg-[#FAF6F1] px-4 py-5 text-center text-xs text-[#756966]">
                          Aucun invité dans votre check-list d&apos;envoi pour ce filtre. Ajoutez
                          un nom ci-dessus pour suivre vos envois.
                        </p>
                      )}
                    </section>

                    {/* Received RSVP Responses Table */}
                    <section className="rounded-3xl border border-[#EAE0D5] bg-white p-5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A97C72]">
                        Réponses enregistrées
                      </p>
                      <h3 className="mt-0.5 font-lora text-xl text-[#4B4242]">
                        Liste des invités RSVP ({filteredRsvpDirectory.length})
                      </h3>

                      {filteredRsvpDirectory.length === 0 ? (
                        <p className="mt-4 rounded-2xl bg-[#FAF6F1] px-4 py-6 text-center text-xs text-[#756966]">
                          Aucune réponse RSVP reçue pour ce filtre pour le moment.
                        </p>
                      ) : (
                        <div className="mt-4 overflow-x-auto">
                          <table className="w-full min-w-[540px] text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#EFE6DC] text-[10px] uppercase tracking-[0.15em] text-[#8E7D78]">
                                <th className="py-2.5 pr-4">Invité</th>
                                <th className="py-2.5 pr-4">Statut</th>
                                <th className="py-2.5 pr-4">Personnes</th>
                                <th className="py-2.5 pr-4">Contact</th>
                                <th className="py-2.5">Message</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F6F0E8]">
                              {filteredRsvpDirectory.map((item) => (
                                <tr key={item.id}>
                                  <td className="py-3 pr-4 font-semibold text-[#4B4242]">
                                    {getFullGuestName(item)}
                                  </td>
                                  <td className="py-3 pr-4">
                                    <span
                                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                        item.attending !== false
                                          ? "bg-[#EBF4EE] text-[#2F6A47]"
                                          : "bg-[#FCECEC] text-[#A23E3E]"
                                      }`}
                                    >
                                      {item.attending !== false ? "Accepté" : "Décliné"}
                                    </span>
                                  </td>
                                  <td className="py-3 pr-4 text-[#4B4242]">
                                    {item.attending !== false ? Number(item.guestCount) || 1 : "0"}
                                  </td>
                                  <td className="py-3 pr-4 text-[#756966]">
                                    {item.email || item.phone || "—"}
                                  </td>
                                  <td className="max-w-[220px] truncate py-3 text-[#756966]">
                                    {item.message || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </div>
                ) : null}

                {/* TAB 3: GUEST MESSAGES */}
                {activeTab === "messages" ? (
                  <section className="rounded-3xl border border-[#EAE0D5] bg-white p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A97C72]">
                          Livre d&apos;or digital
                        </p>
                        <h3 className="mt-0.5 font-lora text-xl text-[#4B4242]">
                          Tous les mots doux de vos invités
                        </h3>
                      </div>
                    </div>

                    {messagePosts.length === 0 ? (
                      <div className="mt-5 rounded-2xl bg-[#FAF6F1] px-6 py-10 text-center">
                        <FiMessageCircle className="mx-auto text-2xl text-[#A97C72]" />
                        <p className="mt-3 text-sm font-semibold text-[#4B4242]">
                          Aucun message reçu pour l&apos;instant
                        </p>
                        <p className="mt-1 text-xs text-[#756966]">
                          Les messages écrits directement depuis votre e-invitation s&apos;affichent
                          automatiquement ici.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {messagePosts.map((msg) => {
                          const isLiked = (workspace.likedPostIds || []).includes(msg.id);
                          return (
                            <article
                              key={msg.id}
                              className="flex flex-col justify-between rounded-2xl border border-[#EFE6DC] bg-[#FCF9F6] p-4"
                            >
                              <div>
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5EAE2] font-lora text-xs font-semibold text-[#98685E]">
                                    {getInitials(getFullGuestName(msg))}
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-[#4B4242]">
                                      {getFullGuestName(msg)}
                                    </p>
                                    <p className="text-[10px] text-[#8E7D78]">
                                      {formatCreatedAt(msg.createdAt)}
                                    </p>
                                  </div>
                                </div>
                                <p className="mt-3 font-lora text-sm italic leading-6 text-[#4B4242]">
                                  &laquo; {msg.message} &raquo;
                                </p>
                              </div>

                              <div className="mt-4 flex items-center justify-between border-t border-[#EFE6DC] pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => togglePostLike(msg.id)}
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                    isLiked ? "text-[#B94A4A]" : "text-[#756966] hover:text-[#4B4242]"
                                  }`}
                                >
                                  <FiHeart size={12} className={isLiked ? "fill-current" : ""} />
                                  {isLiked ? "Aimé" : "J'aime"}
                                </button>
                                <span className="text-[10px] uppercase tracking-[0.14em] text-[#A97C72]">
                                  {msg.entryType === "message" ? "Livre d'or" : "Via RSVP"}
                                </span>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                ) : null}

                {/* TAB 4: GIFT SHOWCASE */}
                {activeTab === "gifts" ? (
                  <div className="space-y-5">
                    {guestSubmittedGifts.length > 0 ? (
                      <section className="rounded-3xl border border-[#EAE0D5] bg-white p-5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A97C72]">
                          Attentions déclarées
                        </p>
                        <h3 className="mt-0.5 font-lora text-xl text-[#4B4242]">
                          Cadeaux offerts par vos invités ({guestSubmittedGifts.length})
                        </h3>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {guestSubmittedGifts.map((entry) => (
                            <div
                              key={entry.id}
                              className="rounded-2xl border border-[#EFE6DC] bg-[#FCF9F6] p-4"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-[#4B4242]">
                                  {getFullGuestName(entry)}
                                </span>
                                <span className="rounded-full bg-[#EBF4EE] px-2.5 py-0.5 text-[10px] font-semibold text-[#2F6A47]">
                                  Annoncé
                                </span>
                              </div>
                              <p className="mt-2 font-lora text-base text-[#A97C72]">
                                {entry.gift}
                              </p>
                            </div>
                          ))}
                        </div>
                      </section>
                    ) : null}

                    <section className="rounded-3xl border border-[#EAE0D5] bg-white p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A97C72]">
                            Vitrine Cadeaux &amp; Cagnotte
                          </p>
                          <h3 className="mt-0.5 font-lora text-xl text-[#4B4242]">
                            Composez votre liste d&apos;attentions
                          </h3>
                          <p className="mt-1 text-xs text-[#756966]">
                            Inspirez vos invités avec des suggestions élégantes ou ajoutez vos
                            propres souhaits pour ce mariage.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openShareModal(activePurchase)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD2C4] bg-[#FAF6F1] px-3.5 py-2 text-xs font-semibold text-[#4B4242] transition hover:border-[#A97C72]"
                        >
                          <FiShare2 size={13} /> Partager le lien
                        </button>
                      </div>

                      {/* Add custom gift wish */}
                      <form
                        onSubmit={handleAddCustomGift}
                        className="mt-4 grid gap-2.5 rounded-2xl border border-[#EFE6DC] bg-[#FCF9F6] p-3.5 sm:grid-cols-2"
                      >
                        <input
                          type="text"
                          value={newGiftTitle}
                          onChange={(e) => setNewGiftTitle(e.target.value)}
                          placeholder="Nom du cadeau (ex: Escapade à Amalfi)"
                          className="rounded-xl border border-[#E4D7CA] bg-white px-3.5 py-2 text-xs text-[#4B4242] placeholder:text-[#9E8E89] focus:border-[#A97C72] focus:outline-none"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={newGiftCategory}
                            onChange={(e) => setNewGiftCategory(e.target.value)}
                            placeholder="Catégorie"
                            className="rounded-xl border border-[#E4D7CA] bg-white px-3 py-2 text-xs text-[#4B4242] focus:border-[#A97C72] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={newGiftAmount}
                            onChange={(e) => setNewGiftAmount(e.target.value)}
                            placeholder="Montant (ex: 300 DT)"
                            className="rounded-xl border border-[#E4D7CA] bg-white px-3 py-2 text-xs text-[#4B4242] focus:border-[#A97C72] focus:outline-none"
                          />
                        </div>
                        <input
                          type="text"
                          value={newGiftDesc}
                          onChange={(e) => setNewGiftDesc(e.target.value)}
                          placeholder="Petite description pour vos proches (optionnel)"
                          className="rounded-xl border border-[#E4D7CA] bg-white px-3.5 py-2 text-xs text-[#4B4242] placeholder:text-[#9E8E89] focus:border-[#A97C72] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#A97C72] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8E6258]"
                        >
                          <FiPlus size={13} /> Ajouter à la vitrine
                        </button>
                      </form>

                      {/* Gift Cards Grid */}
                      <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        {(workspace.customGifts || []).map((gift) => (
                          <article
                            key={gift.id}
                            className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                              gift.claimed
                                ? "border-[#CFE2D5] bg-[#F6FBF7]"
                                : "border-[#E6D9CB] bg-white"
                            }`}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="rounded-full bg-[#F5ECE5] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A6D63]">
                                  {gift.category}
                                </span>
                                <span className="text-xs font-semibold text-[#4B4242]">
                                  {gift.amountLabel}
                                </span>
                              </div>
                              <h4 className="mt-2 font-lora text-lg text-[#4B4242]">
                                {gift.title}
                              </h4>
                              {gift.description ? (
                                <p className="mt-1 text-xs leading-5 text-[#756966]">
                                  {gift.description}
                                </p>
                              ) : null}
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-[#F3ECE4] pt-3">
                              <button
                                type="button"
                                onClick={() => toggleCustomGiftClaimed(gift.id)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                                  gift.claimed
                                    ? "bg-[#EBF4EE] text-[#2F6A47]"
                                    : "bg-[#FAF6F1] text-[#6B5D59] hover:bg-[#EFE6DC]"
                                }`}
                              >
                                <FiCheck size={12} />
                                {gift.claimed ? "Offert / Reçu" : "Marquer reçu"}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCustomGift(gift.id)}
                                aria-label={`Supprimer ${gift.title}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#9E8E89] transition hover:bg-rose-50 hover:text-rose-700"
                              >
                                <FiTrash2 size={13} />
                              </button>
                            </div>
                          </article>
                        ))}

                        {STARTER_GIFT_SHOWCASE.map((starter) => (
                          <article
                            key={starter.id}
                            className="flex flex-col justify-between rounded-2xl border border-[#EAE0D5] bg-[#FCF9F6] p-4"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="rounded-full bg-[#EFE6DC] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7C5A52]">
                                  {starter.category} · Suggestion
                                </span>
                                <span className="text-xs font-semibold text-[#4B4242]">
                                  {starter.amountLabel}
                                </span>
                              </div>
                              <h4 className="mt-2 font-lora text-lg text-[#4B4242]">
                                {starter.title}
                              </h4>
                              <p className="mt-1 text-xs leading-5 text-[#756966]">
                                {starter.description}
                              </p>
                            </div>
                            <div className="mt-4 flex items-center justify-between border-t border-[#EFE6DC] pt-3">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#A97C72]">
                                <FiGift size={12} /> Carte vitrine Lovely
                              </span>
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  </div>
                ) : null}
              </div>

              {/* Sticky Right Invitation Preview Sidebar */}
              <InviteLiveSidebar
                purchase={activePurchase}
                onOpenShare={(purchase) => openShareModal(purchase)}
              />
            </div>
          </>
        )}
      </main>

      <QrShareModal
        open={Boolean(shareModalPurchase)}
        onClose={() => {
          setShareModalPurchase(null);
          setShareModalGuest(null);
        }}
        purchase={shareModalPurchase}
        guest={shareModalGuest}
        onMarkGuestSent={(guestId) => markGuestSent(guestId)}
      />

      <EditInviteDetailsModal
        open={Boolean(editModalPurchase)}
        onClose={() => setEditModalPurchase(null)}
        purchase={editModalPurchase}
        user={user}
        onSaved={(updatedInvite, previousId) => {
          setInvites((prev) =>
            prev.map((inv) => (inv.id === previousId ? updatedInvite : inv))
          );
          setSelectedPurchaseId(`invite:${updatedInvite.id}`);
        }}
      />

      <DigitalHomeFooter />
    </div>
  );
}

export default ClientEspacePage;
