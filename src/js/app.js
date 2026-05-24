(function () {
  const STORAGE_KEY = "nt-plan-state";
  const SESSION_AUTH_KEY = "nt-plan-session-auth";
  const data = window.NT_MOCK_DATA || {};

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const mergeRecipeCatalog = (savedRecipes) => {
    const savedList = Array.isArray(savedRecipes) ? savedRecipes : [];
    const defaultRecipes = clone(data.recipes || []);
    const savedMap = new Map(savedList.map((recipe) => [recipe.id, recipe]));
    const mergedDefaults = defaultRecipes.map((recipe) => {
      if (!savedMap.has(recipe.id)) {
        return recipe;
      }

      const savedRecipe = savedMap.get(recipe.id);
      return {
        ...recipe,
        ...savedRecipe,
        imageUrl: recipe.imageUrl,
        imageAlt: recipe.imageAlt,
        thumbnail: recipe.thumbnail
      };
    });
    const extraRecipes = savedList.filter((recipe) => !defaultRecipes.some((defaultRecipe) => defaultRecipe.id === recipe.id));
    return [...mergedDefaults, ...extraRecipes];
  };
  const escapeHtml = (value) => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

  const initialState = {
    user: data.user || { email: "", nickname: "사용자", isLoggedIn: false, rememberSession: false },
    members: data.members || [],
    fridgeItems: data.fridgeItems || [],
    recipes: mergeRecipeCatalog(data.recipes || []),
    shoppingItems: data.shoppingItems || [],
    weeklyPlan: data.weeklyPlan || {},
    savedWeeklyPlans: data.savedWeeklyPlans || [],
    weeklyChecklist: data.weeklyChecklist || {}
  };

  const readState = () => {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return clone(initialState);
    }

    try {
      const parsed = JSON.parse(saved);
      return {
        user: {
          ...clone(initialState.user),
          ...(parsed.user || {})
        },
        members: Array.isArray(parsed.members) ? parsed.members : clone(initialState.members),
        fridgeItems: Array.isArray(parsed.fridgeItems) ? parsed.fridgeItems : clone(initialState.fridgeItems),
        recipes: mergeRecipeCatalog(parsed.recipes),
        shoppingItems: Array.isArray(parsed.shoppingItems) ? parsed.shoppingItems : clone(initialState.shoppingItems),
        weeklyPlan: parsed.weeklyPlan && typeof parsed.weeklyPlan === "object" ? parsed.weeklyPlan : clone(initialState.weeklyPlan),
        savedWeeklyPlans: Array.isArray(parsed.savedWeeklyPlans) ? parsed.savedWeeklyPlans : clone(initialState.savedWeeklyPlans),
        weeklyChecklist: parsed.weeklyChecklist && typeof parsed.weeklyChecklist === "object" ? parsed.weeklyChecklist : clone(initialState.weeklyChecklist)
      };
    } catch (error) {
      return clone(initialState);
    }
  };

  let state = readState();

  if (state.user.isLoggedIn && !state.user.rememberSession && sessionStorage.getItem(SESSION_AUTH_KEY) !== "1") {
    state.user = {
      email: "",
      nickname: "사용자",
      isLoggedIn: false,
      rememberSession: false
    };
  }

  const saveState = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent("nt-state-change", { detail: clone(state) }));
  };

  const getState = () => clone(state);
  const setState = (updater) => {
    state = typeof updater === "function" ? updater(clone(state)) : updater;
    saveState();
  };

  const getTodayString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const diffDays = (dateString) => {
    const target = new Date(`${dateString}T00:00:00`);
    const today = new Date(`${getTodayString()}T00:00:00`);
    return Math.round((target - today) / 86400000);
  };

  const getStatusMeta = (dateString) => {
    const diff = diffDays(dateString);

    if (diff <= 1) {
      return { text: "임박", className: "badge-red" };
    }

    if (diff <= 3) {
      return { text: "주의", className: "badge-yellow" };
    }

    return { text: "안전", className: "badge-green" };
  };

  const formatQuantity = (item) => item.unit ? `${item.quantity}${item.unit}` : `${item.quantity}`;
  const normalizeEmail = (email) => email.trim().toLowerCase();
  const findMemberByEmail = (email) => state.members.find((member) => normalizeEmail(member.email) === normalizeEmail(email));
  const parseCookingMinutes = (cookingTime) => Number(String(cookingTime).replace(/[^0-9]/g, "")) || 0;
  const svgIcon = (name, className = "") => {
    const classes = className ? ` class="${className}"` : "";

    if (name === "search") {
      return `<svg${classes} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2"/><path d="M20 20L16.65 16.65" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    }

    if (name === "clock") {
      return `<svg${classes} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 7V12L15.5 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }

    if (name === "servings") {
      return `<svg${classes} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M16 19V17C16 15.3431 14.6569 14 13 14H7C5.34315 14 4 15.3431 4 17V19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="8" r="3" stroke="currentColor" stroke-width="2"/><path d="M20 19V17C20 15.8954 19.1046 15 18 15H17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M15 5.13C16.7252 5.57006 18 7.13616 18 9C18 10.8638 16.7252 12.4299 15 12.87" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    }

    if (name === "spark") {
      return `<svg${classes} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L13.9 8.1L19 10L13.9 11.9L12 17L10.1 11.9L5 10L10.1 8.1L12 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
    }

    if (name === "back") {
      return `<svg${classes} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }

    return "";
  };
  const recipeThumbStyle = (recipe) => {
    const thumb = recipe.thumbnail || {};
    const start = thumb.start || "#94a3b8";
    const end = thumb.end || "#cbd5e1";
    const accent = thumb.accent || "#e2e8f0";
    return `style="--thumb-start:${start}; --thumb-end:${end}; --thumb-accent:${accent};"`;
  };
  const recipeThumbMarkup = (recipe) => {
    if (recipe.imageUrl) {
      return `
        <div class="recipe-thumbnail recipe-thumbnail-photo">
          <img src="${escapeHtml(recipe.imageUrl)}" alt="${escapeHtml(recipe.imageAlt || `${recipe.title} 사진`)}" loading="lazy" />
          <div class="recipe-thumbnail-overlay"></div>
        </div>
      `;
    }

    return `
      <div class="recipe-thumbnail" ${recipeThumbStyle(recipe)}>
        <div class="recipe-thumbnail-orb orb-a"></div>
        <div class="recipe-thumbnail-orb orb-b"></div>
        <div class="recipe-thumbnail-orb orb-c"></div>
      </div>
    `;
  };

  const getFridgeNames = () => new Set(state.fridgeItems.map((item) => item.name));
  const getRecipeById = (recipeId) => state.recipes.find((recipe) => recipe.id === Number(recipeId)) || state.recipes[0];
  const getNutritionMeta = (recipe) => recipe.nutrition || { calories: 0, carbs: 0, protein: 0, fat: 0 };
  const mealToneClass = (mealLabel) => {
    if (mealLabel === "아침") {
      return "meal-morning";
    }

    if (mealLabel === "점심") {
      return "meal-lunch";
    }

    return "meal-dinner";
  };
  const getWeekStartDate = () => {
    const today = new Date();
    const currentDay = today.getDay();
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    start.setDate(today.getDate() + diffToMonday);
    return start;
  };
  const formatWeekDate = (date) => `${date.getMonth() + 1}/${date.getDate()}`;
  const getWeeklyMealPlan = (recipes) => {
    const dayLabels = ["월", "화", "수", "목", "금", "토", "일"];
    const mealLabels = ["아침", "점심", "저녁"];
    const weekStartDate = getWeekStartDate();
    const sortedRecipes = [...recipes]
      .map((recipe) => ({ ...recipe, analysis: getRecipeAnalysis(recipe) }))
      .sort((left, right) => right.analysis.matchRate - left.analysis.matchRate);

    return dayLabels.map((day, dayIndex) => ({
      day,
      date: new Date(weekStartDate.getFullYear(), weekStartDate.getMonth(), weekStartDate.getDate() + dayIndex),
      dateLabel: formatWeekDate(new Date(weekStartDate.getFullYear(), weekStartDate.getMonth(), weekStartDate.getDate() + dayIndex)),
      meals: mealLabels.map((mealLabel, mealIndex) => {
        const planKey = `${day}-${mealLabel}`;
        const assignedRecipeId = state.weeklyPlan && state.weeklyPlan[planKey];
        const recipe = sortedRecipes.find((item) => item.id === assignedRecipeId)
          || sortedRecipes[(dayIndex * mealLabels.length + mealIndex) % sortedRecipes.length];
        return {
          label: mealLabel,
          key: planKey,
          recipe
        };
      })
    }));
  };
  const getWeeklyPlanRecipeMap = (recipes) => getWeeklyMealPlan(recipes).reduce((accumulator, dayPlan) => {
    dayPlan.meals.forEach((meal) => {
      accumulator[meal.key] = meal.recipe.id;
    });
    return accumulator;
  }, {});
  const getWeeklyShoppingChecklist = (recipes) => {
    const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]));
    const planRecipeIds = Object.values(getWeeklyPlanRecipeMap(recipes));
    const ingredientMap = new Map();

    [...new Set(planRecipeIds)].forEach((recipeId) => {
      const recipe = recipeMap.get(recipeId);

      if (!recipe) {
        return;
      }

      const analysis = getRecipeAnalysis(recipe);
      analysis.missing.forEach((ingredient) => {
        const existing = ingredientMap.get(ingredient) || { name: ingredient, count: 0, recipes: [] };
        existing.count += 1;
        existing.recipes.push(recipe.title);
        ingredientMap.set(ingredient, existing);
      });
    });

    return [...ingredientMap.values()].sort((left, right) => left.name.localeCompare(right.name, "ko"));
  };
  const formatDateTime = (dateString) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return new Intl.DateTimeFormat("ko-KR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  };
  const RECIPE_CATEGORY_MAP = {
    한식: [
      "김치볶음밥", "제육볶음", "간장돼지불고기", "닭갈비", "카레라이스", "짜장밥", "오므라이스", "순두부찌개", "김치찌개",
      "떡국", "비빔국수", "계란간장밥", "두부조림", "계란말이", "양파 소고기 덮밥", "마파두부", "규동", "치킨마요덮밥",
      "부대찌개", "닭볶음탕", "대파 계란국", "된장찌개"
    ],
    분식: ["라볶이", "계란토스트", "또띠아 피자"],
    양식: ["토마토 파스타", "크림 파스타", "로제 파스타", "감바스 알 아히요", "리조또", "프렌치토스트", "감자 오믈렛", "우유 감자수프"],
    일식: ["참치마요 덮밥", "스팸마요 덮밥", "오코노미야끼"]
  };
  const getRecipeCategory = (recipe) => Object.entries(RECIPE_CATEGORY_MAP).find(([, titles]) => titles.includes(recipe.title))?.[0] || "기타";
  const getDifficultyBadgeClass = (difficulty) => {
    if (difficulty === "쉬움") {
      return "badge-green";
    }

    if (difficulty === "보통") {
      return "badge-yellow";
    }

    return "badge-red";
  };
  const addMissingIngredientsFromRecipes = (recipeIds) => {
    const uniqueRecipeIds = [...new Set(recipeIds)];
    return uniqueRecipeIds.reduce((accumulator, recipeId) => {
      const result = addMissingIngredientsFromRecipe(recipeId);
      return {
        addedCount: accumulator.addedCount + result.addedCount,
        skippedCount: accumulator.skippedCount + result.skippedCount
      };
    }, { addedCount: 0, skippedCount: 0 });
  };

  const getRecipeAnalysis = (recipe) => {
    const fridgeNames = getFridgeNames();
    const available = recipe.ingredients.filter((ingredient) => fridgeNames.has(ingredient));
    const missing = recipe.ingredients.filter((ingredient) => !fridgeNames.has(ingredient));
    const matchRate = recipe.ingredients.length === 0 ? 0 : Math.round((available.length / recipe.ingredients.length) * 100);

    return { available, missing, matchRate };
  };

  const getShoppingSummary = () => {
    const total = state.shoppingItems.length;
    const completed = state.shoppingItems.filter((item) => item.checked).length;
    const remaining = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    return { total, completed, remaining, progress };
  };

  const createId = () => Date.now() + Math.floor(Math.random() * 1000);

  const addShoppingItem = (item) => {
    const trimmedName = item.name.trim();
    const trimmedQuantity = item.quantity.trim() || "1";

    if (!trimmedName) {
      return { added: false, reason: "이름 없음" };
    }

    const existingItem = state.shoppingItems.find((shoppingItem) => shoppingItem.name === trimmedName && !shoppingItem.checked);

    if (existingItem) {
      existingItem.quantity = trimmedQuantity;
      existingItem.source = item.source;
      existingItem.recipeId = item.recipeId || existingItem.recipeId || null;
      saveState();
      return { added: false, reason: "이미 존재" };
    }

      state.shoppingItems.unshift({
      id: createId(),
      name: trimmedName,
      quantity: trimmedQuantity,
      source: item.source || "수동 추가",
      checked: false,
      recipeId: item.recipeId || null
    });
    saveState();
    return { added: true };
  };

  const addMissingIngredientsFromRecipe = (recipeId) => {
    const recipe = getRecipeById(recipeId);

    if (!recipe) {
      return { addedCount: 0, skippedCount: 0 };
    }

    const analysis = getRecipeAnalysis(recipe);
    let addedCount = 0;
    let skippedCount = 0;

    analysis.missing.forEach((ingredient) => {
      const result = addShoppingItem({
        name: ingredient,
        quantity: "1",
        source: "레시피 기반 자동 생성",
        recipeId: recipe.id
      });

      if (result.added) {
        addedCount += 1;
      } else {
        skippedCount += 1;
      }
    });

    return { addedCount, skippedCount };
  };

  const app = {
    getState,
    resetState() {
      state = clone(initialState);
      saveState();
    },
    setUser(user) {
      setState((current) => ({
        ...current,
        user: {
          ...current.user,
          ...user,
          isLoggedIn: true
        }
      }));
    },
    registerMember(member) {
      const nextEmail = normalizeEmail(member.email || "");
      const nextPassword = (member.password || "").trim();
      const nextNickname = (member.nickname || "").trim();

      if (!nextEmail || !nextPassword || !nextNickname) {
        return { ok: false, reason: "missing-fields" };
      }

      if (nextPassword.length < 8) {
        return { ok: false, reason: "weak-password" };
      }

      if (findMemberByEmail(nextEmail)) {
        return { ok: false, reason: "duplicate-email" };
      }

      state.members.unshift({
        id: createId(),
        email: nextEmail,
        password: nextPassword,
        nickname: nextNickname,
        createdAt: new Date().toISOString()
      });
      saveState();
      return { ok: true };
    },
    loginMember(credentials) {
      const nextEmail = normalizeEmail(credentials.email || "");
      const nextPassword = (credentials.password || "").trim();
      const shouldRememberSession = Boolean(credentials.rememberSession);
      const member = findMemberByEmail(nextEmail);

      if (!member) {
        return { ok: false, reason: "member-not-found" };
      }

      if (member.password !== nextPassword) {
        return { ok: false, reason: "wrong-password" };
      }

      state.user = {
        email: member.email,
        nickname: member.nickname,
        isLoggedIn: true,
        rememberSession: shouldRememberSession
      };
      sessionStorage.setItem(SESSION_AUTH_KEY, "1");
      saveState();
      return { ok: true, member: clone(member) };
    },
    logout() {
      state.user = {
        email: "",
        nickname: "사용자",
        isLoggedIn: false,
        rememberSession: false
      };
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      saveState();
    },
    updateProfile(profile) {
      const nextNickname = (profile.nickname || "").trim();

      if (!nextNickname) {
        return { ok: false, reason: "missing-nickname" };
      }

      state.user = {
        ...state.user,
        nickname: nextNickname
      };
      state.members = state.members.map((member) => normalizeEmail(member.email) === normalizeEmail(state.user.email)
        ? { ...member, nickname: nextNickname }
        : member);
      saveState();
      return { ok: true };
    },
    updateWeeklyMeal(planKey, recipeId) {
      state.weeklyPlan = {
        ...(state.weeklyPlan || {}),
        [planKey]: recipeId
      };
      saveState();
      return { ok: true };
    },
    swapWeeklyMeals(sourceKey, targetKey, recipes) {
      const currentAssignments = getWeeklyPlanRecipeMap(recipes || state.recipes);
      const sourceRecipeId = currentAssignments[sourceKey];
      const targetRecipeId = currentAssignments[targetKey];

      if (!sourceRecipeId || !targetRecipeId) {
        return { ok: false };
      }

      state.weeklyPlan = {
        ...(state.weeklyPlan || {}),
        [sourceKey]: targetRecipeId,
        [targetKey]: sourceRecipeId
      };
      saveState();
      return { ok: true };
    },
    saveWeeklyPlanSnapshot(name, recipes) {
      const trimmedName = (name || "").trim();

      if (!trimmedName) {
        return { ok: false, reason: "missing-name" };
      }

      const assignments = getWeeklyPlanRecipeMap(recipes || state.recipes);
      state.savedWeeklyPlans = [
        {
          id: createId(),
          name: trimmedName,
          createdAt: new Date().toISOString(),
          assignments
        },
        ...(state.savedWeeklyPlans || [])
      ].slice(0, 8);
      saveState();
      return { ok: true };
    },
    applySavedWeeklyPlan(planId) {
      const selectedPlan = (state.savedWeeklyPlans || []).find((item) => item.id === planId);

      if (!selectedPlan) {
        return { ok: false };
      }

      state.weeklyPlan = {
        ...(selectedPlan.assignments || {})
      };
      saveState();
      return { ok: true };
    },
    deleteSavedWeeklyPlan(planId) {
      state.savedWeeklyPlans = (state.savedWeeklyPlans || []).filter((item) => item.id !== planId);
      saveState();
      return { ok: true };
    },
    toggleWeeklyChecklistItem(name, checked) {
      const key = (name || "").trim();

      if (!key) {
        return { ok: false };
      }

      state.weeklyChecklist = {
        ...(state.weeklyChecklist || {}),
        [key]: Boolean(checked)
      };
      saveState();
      return { ok: true };
    },
    addMissingIngredientsFromRecipes,
    addFridgeItem(item) {
      const nextItem = {
        id: createId(),
        name: item.name.trim(),
        category: item.category.trim(),
        quantity: item.quantity.trim(),
        unit: item.unit.trim(),
        expirationDate: item.expirationDate
      };

      if (!nextItem.name || !nextItem.category || !nextItem.quantity || !nextItem.unit || !nextItem.expirationDate) {
        return false;
      }

      state.fridgeItems.unshift(nextItem);
      saveState();
      return true;
    },
    updateFridgeItem(itemId, patch) {
      state.fridgeItems = state.fridgeItems.map((item) => item.id === itemId ? { ...item, ...patch } : item);
      saveState();
    },
    deleteFridgeItem(itemId) {
      state.fridgeItems = state.fridgeItems.filter((item) => item.id !== itemId);
      saveState();
    },
    addShoppingItem,
    toggleShoppingItem(itemId, checked) {
      state.shoppingItems = state.shoppingItems.map((item) => item.id === itemId ? { ...item, checked } : item);
      saveState();
    },
    deleteShoppingItem(itemId) {
      state.shoppingItems = state.shoppingItems.filter((item) => item.id !== itemId);
      saveState();
    },
    addMissingIngredientsFromRecipe,
    getRecipeAnalysis,
    getStatusMeta
  };

  const mountDashboard = () => {
    const weeklyPlanModal = document.getElementById("weekly-plan-modal");
    const weeklyPlanModalTitle = document.getElementById("weekly-plan-modal-title");
    const weeklyPlanModalList = document.getElementById("weekly-plan-modal-list");
    const closeWeeklyPlanModalButton = document.getElementById("close-weekly-plan-modal");
    const cancelWeeklyPlanModalButton = document.getElementById("cancel-weekly-plan-modal");
    let selectedPlanKey = "";

    const closeWeeklyPlanModal = () => {
      weeklyPlanModal.style.display = "none";
      document.body.classList.remove("modal-open");
      selectedPlanKey = "";
    };

    const openWeeklyPlanModal = (planKey, dayLabel, mealLabel) => {
      selectedPlanKey = planKey;
      weeklyPlanModalTitle.textContent = `${dayLabel}요일 ${mealLabel} 식단 변경`;
      const current = app.getState();
      const analyzedRecipes = current.recipes
        .map((recipe) => ({ ...recipe, analysis: getRecipeAnalysis(recipe) }))
        .sort((left, right) => right.analysis.matchRate - left.analysis.matchRate);

      weeklyPlanModalList.innerHTML = analyzedRecipes.map((recipe) => `
        <button type="button" class="weekly-plan-option" data-recipe-id="${recipe.id}">
          <div class="weekly-plan-option-thumb">${recipeThumbMarkup(recipe)}</div>
          <div class="weekly-plan-option-body">
            <strong>${escapeHtml(recipe.title)}</strong>
            <div class="weekly-plan-option-meta">
              <span>재료 매칭 ${recipe.analysis.matchRate}%</span>
            </div>
          </div>
        </button>
      `).join("");

      weeklyPlanModal.style.display = "flex";
      document.body.classList.add("modal-open");
    };

    const render = () => {
      const current = app.getState();
      const urgentItems = current.fridgeItems
        .map((item) => ({ ...item, statusMeta: getStatusMeta(item.expirationDate) }))
        .filter((item) => item.statusMeta.text === "임박")
        .sort((left, right) => left.expirationDate.localeCompare(right.expirationDate));
      const recipeCards = current.recipes
        .map((recipe) => ({ ...recipe, analysis: getRecipeAnalysis(recipe) }))
        .sort((left, right) => right.analysis.matchRate - left.analysis.matchRate);
      const weeklyPlan = getWeeklyMealPlan(current.recipes);
      const shoppingSummary = getShoppingSummary();

      document.getElementById("dashboard-nickname").textContent = `${current.user.nickname}님, 오늘도 냉장고를 똑똑하게 관리해볼까요?`;
      document.getElementById("dashboard-sidebar-status").textContent = urgentItems.length > 0
        ? `유통기한 임박 재료 ${urgentItems.length}개가 있어요. 먼저 활용할 레시피를 확인해보세요.`
        : "임박 재료가 없어요. 지금은 새 재료를 활용하기 좋은 타이밍입니다.";
      document.getElementById("stat-fridge-count").textContent = String(current.fridgeItems.length);
      document.getElementById("stat-recipe-count").textContent = String(recipeCards.length);
      document.getElementById("stat-shopping-count").textContent = String(shoppingSummary.remaining);

      document.getElementById("recipe-recommendations").innerHTML = recipeCards.slice(0, 3).map((recipe, index) => `
        <article class="recipe-card recipe-card-large dashboard-recipe-card">
          ${recipeThumbMarkup(recipe)}
          <div class="recipe-card-head">
            <div>
              <div class="recipe-card-category">${escapeHtml(getRecipeCategory(recipe))}</div>
              <h3>${escapeHtml(recipe.title)}</h3>
              <p>${escapeHtml(recipe.description)}</p>
            </div>
            <span class="badge ${getDifficultyBadgeClass(recipe.difficulty)}">${escapeHtml(recipe.difficulty)}</span>
          </div>
          <div class="recipe-card-meta">
            <span>${svgIcon("clock", "recipe-inline-icon")} ${escapeHtml(recipe.cookingTime)}</span>
            <span>${svgIcon("servings", "recipe-inline-icon")} ${escapeHtml(recipe.servings || "2인분")}</span>
          </div>
          <div class="recipe-progress-head">
            <span>보유 재료 매칭</span>
            <strong>${recipe.analysis.matchRate}%</strong>
          </div>
          <div class="progress-bar recipe-progress">
            <div class="progress-fill recipe-progress-green" style="width:${recipe.analysis.matchRate}%;"></div>
          </div>
          <p class="dashboard-recipe-missing">부족 재료: ${recipe.analysis.missing.length ? recipe.analysis.missing.map(escapeHtml).join(", ") : "없음"}</p>
          <a href="./recipe-detail.html?recipeId=${recipe.id}" class="btn recipe-card-link">상세 보기</a>
        </article>
      `).join("");

      document.getElementById("weekly-plan-grid").innerHTML = weeklyPlan.map((dayPlan) => `
        <article class="weekly-day-card dashboard-weekly-day-card">
          <div class="weekly-day-head">
            <div class="dashboard-weekly-day-title">
              <strong>${dayPlan.day}요일</strong>
              <span class="dashboard-weekly-date-chip">${dayPlan.dateLabel}</span>
            </div>
            <div class="weekly-day-meta">
              <span>${dayPlan.meals.length}끼</span>
            </div>
          </div>
          <div class="weekly-meal-list">
            ${dayPlan.meals.map((meal) => `
              <div class="weekly-meal-item dashboard-weekly-meal-item">
                <div class="dashboard-weekly-meal-top">
                  <span class="weekly-meal-label ${mealToneClass(meal.label)}">${meal.label}</span>
                  <span class="dashboard-weekly-meal-kcal">${getNutritionMeta(meal.recipe).calories}kcal</span>
                </div>
                <div class="weekly-meal-content">
                  <button type="button" class="weekly-meal-link" data-recipe-id="${meal.recipe.id}">
                    <strong>${escapeHtml(meal.recipe.title)}</strong>
                    <span>${escapeHtml(meal.recipe.cookingTime)} · ${escapeHtml(meal.recipe.servings || "2인분")}</span>
                  </button>
                  <button type="button" class="weekly-meal-edit" data-plan-key="${meal.key}" data-day="${dayPlan.day}" data-meal="${meal.label}">변경</button>
                </div>
              </div>
            `).join("")}
          </div>
        </article>
      `).join("");
    };

    document.getElementById("weekly-plan-grid").addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const recipeLink = target.closest("[data-recipe-id]");
      const editButton = target.closest("[data-plan-key]");

      if (recipeLink instanceof HTMLElement) {
        window.location.href = `./recipe-detail.html?recipeId=${recipeLink.dataset.recipeId}`;
        return;
      }

      if (editButton instanceof HTMLElement) {
        openWeeklyPlanModal(editButton.dataset.planKey, editButton.dataset.day, editButton.dataset.meal);
      }
    });

    weeklyPlanModalList.addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const option = target.closest("[data-recipe-id]");

      if (!(option instanceof HTMLElement) || !selectedPlanKey) {
        return;
      }

      app.updateWeeklyMeal(selectedPlanKey, Number(option.dataset.recipeId));
      closeWeeklyPlanModal();
    });

    closeWeeklyPlanModalButton.addEventListener("click", closeWeeklyPlanModal);
    cancelWeeklyPlanModalButton.addEventListener("click", closeWeeklyPlanModal);
    weeklyPlanModal.addEventListener("click", (event) => {
      if (event.target === weeklyPlanModal) {
        closeWeeklyPlanModal();
      }
    });

    render();
    window.addEventListener("nt-state-change", render);
  };

  const mountWeeklyPlanPage = () => {
    const planContainer = document.getElementById("weekly-plan-page-grid");
    const checklistContainer = document.getElementById("weekly-shopping-checklist");
    const message = document.getElementById("weekly-plan-page-message");
    const addShoppingButton = document.getElementById("weekly-plan-add-shopping");
    let draggedPlanKey = "";

    const render = () => {
      const current = app.getState();
      const weeklyPlan = getWeeklyMealPlan(current.recipes);
      const checklist = getWeeklyShoppingChecklist(current.recipes);
      const visibleChecklist = checklist.slice(0, 4);
      const checkedMap = current.weeklyChecklist || {};

      planContainer.innerHTML = weeklyPlan.map((dayPlan) => `
        <article class="weekly-day-card weekly-day-card-page">
          <div class="weekly-day-card-page-accent"></div>
          <div class="weekly-day-head">
            <div class="weekly-plan-page-day-title">
              <strong>${dayPlan.day}요일</strong>
              <span class="weekly-plan-page-date-chip">${dayPlan.dateLabel}</span>
            </div>
            <div class="weekly-day-meta">
              <span>${dayPlan.meals.length}끼 구성</span>
            </div>
          </div>
          <div class="weekly-meal-list">
            ${dayPlan.meals.map((meal) => `
              <div class="weekly-meal-item weekly-meal-item-draggable" data-plan-key="${meal.key}" draggable="true">
                <div class="weekly-plan-page-meal-top">
                  <span class="weekly-meal-label ${mealToneClass(meal.label)}">${meal.label}</span>
                  <span class="weekly-plan-page-kcal">${getNutritionMeta(meal.recipe).calories}kcal</span>
                </div>
                <div class="weekly-meal-content">
                  <button type="button" class="weekly-meal-link" data-recipe-id="${meal.recipe.id}">
                    <strong>${escapeHtml(meal.recipe.title)}</strong>
                    <span>${escapeHtml(meal.recipe.cookingTime)} · ${escapeHtml(meal.recipe.servings || "2인분")}</span>
                  </button>
                </div>
              </div>
            `).join("")}
          </div>
        </article>
      `).join("");

      checklistContainer.innerHTML = checklist.length === 0
        ? `<div class="list-item" style="justify-content:center; color:#6b8d84;">현재 주간 식단 기준 추가로 살 재료가 없습니다.</div>`
        : `
            ${visibleChecklist.map((item) => `
            <label class="weekly-shopping-item ${checkedMap[item.name] ? "is-complete" : ""}">
              <div class="weekly-shopping-check">
                <input type="checkbox" data-weekly-check="${escapeHtml(item.name)}" ${checkedMap[item.name] ? "checked" : ""} />
              </div>
              <div class="weekly-shopping-body">
                <strong>${escapeHtml(item.name)}</strong>
                <p>${escapeHtml(item.recipes.slice(0, 3).join(", "))}${item.recipes.length > 3 ? ` 외 ${item.recipes.length - 3}개 메뉴` : ""}</p>
              </div>
              <span class="badge badge-green">${item.count}회 필요</span>
            </label>
          `).join("")}
            ${checklist.length > visibleChecklist.length
              ? `<div class="list-item" style="justify-content:center; color:#6b8d84;">외 ${checklist.length - visibleChecklist.length}개 항목</div>`
              : ""}
          `;
    };

    planContainer.addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const recipeLink = target.closest("[data-recipe-id]");

      if (recipeLink instanceof HTMLElement) {
        window.location.href = `./recipe-detail.html?recipeId=${recipeLink.dataset.recipeId}`;
      }
    });

    planContainer.addEventListener("dragstart", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const card = target.closest("[data-plan-key]");

      if (!(card instanceof HTMLElement)) {
        return;
      }

      draggedPlanKey = card.dataset.planKey;
      card.classList.add("is-dragging");
    });

    planContainer.addEventListener("dragend", (event) => {
      const target = event.target;

      if (target instanceof HTMLElement) {
        target.classList.remove("is-dragging");
      }

      draggedPlanKey = "";
      planContainer.querySelectorAll(".is-drop-target").forEach((element) => element.classList.remove("is-drop-target"));
    });

    planContainer.addEventListener("dragover", (event) => {
      event.preventDefault();
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const card = target.closest("[data-plan-key]");

      if (!(card instanceof HTMLElement) || !draggedPlanKey || card.dataset.planKey === draggedPlanKey) {
        return;
      }

      planContainer.querySelectorAll(".is-drop-target").forEach((element) => element.classList.remove("is-drop-target"));
      card.classList.add("is-drop-target");
    });

    planContainer.addEventListener("drop", (event) => {
      event.preventDefault();
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const card = target.closest("[data-plan-key]");

      if (!(card instanceof HTMLElement) || !draggedPlanKey || card.dataset.planKey === draggedPlanKey) {
        return;
      }

      app.swapWeeklyMeals(draggedPlanKey, card.dataset.planKey, app.getState().recipes);
    });

    checklistContainer.addEventListener("change", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLInputElement)) {
        return;
      }

      if (!target.matches("[data-weekly-check]")) {
        return;
      }

      app.toggleWeeklyChecklistItem(target.dataset.weeklyCheck, target.checked);
    });

    addShoppingButton.addEventListener("click", () => {
      const weeklyPlan = getWeeklyMealPlan(app.getState().recipes);
      const recipeIds = weeklyPlan.flatMap((day) => day.meals.map((meal) => meal.recipe.id));
      const result = app.addMissingIngredientsFromRecipes(recipeIds);
      message.textContent = result.addedCount > 0
        ? `주간 식단표 기준 부족 재료 ${result.addedCount}개를 장보기 리스트에 추가했습니다.`
        : "추가할 부족 재료가 없거나 이미 장보기 리스트에 있습니다.";
      message.style.display = "block";
      message.style.color = result.addedCount > 0 ? "#117a65" : "#6b8d84";
    });

    render();
    window.addEventListener("nt-state-change", render);
  };

  const mountFridge = () => {
    const form = document.getElementById("fridge-form");
    const nameInput = document.getElementById("fridge-name");
    const categoryInput = document.getElementById("fridge-category");
    const quantityInput = document.getElementById("fridge-quantity");
    const unitInput = document.getElementById("fridge-unit");
    const expirationInput = document.getElementById("fridge-expiration");
    const searchInput = document.getElementById("fridge-search");
    const filterInput = document.getElementById("fridge-filter");
    const message = document.getElementById("fridge-message");
    const tableBody = document.getElementById("fridge-table-body");
    const modal = document.getElementById("fridge-modal");
    const openModalButton = document.getElementById("open-fridge-modal");
    const closeModalButton = document.getElementById("close-fridge-modal");
    const cancelModalButton = document.getElementById("cancel-fridge-modal");

    const setMessage = (text) => {
      message.textContent = text;
      message.style.display = text ? "block" : "none";
    };

    const openModal = () => {
      modal.style.display = "flex";
      document.body.classList.add("modal-open");
      nameInput.focus();
    };

    const closeModal = () => {
      modal.style.display = "none";
      document.body.classList.remove("modal-open");
      form.reset();
      quantityInput.value = "1";
      unitInput.value = "개";
      expirationInput.value = getTodayString();
    };

    const render = () => {
      const current = app.getState();
      const searchKeyword = searchInput.value.trim();
      const categoryKeyword = filterInput.value;
      const filteredItems = current.fridgeItems.filter((item) => {
        const matchesSearch = !searchKeyword || item.name.includes(searchKeyword);
        const matchesCategory = categoryKeyword === "전체" || item.category === categoryKeyword;
        return matchesSearch && matchesCategory;
      });

      tableBody.innerHTML = filteredItems.length === 0
        ? `<tr><td colspan="6" style="text-align:center; color:#64748b;">조건에 맞는 식재료가 없습니다.</td></tr>`
        : filteredItems.map((item) => {
            const statusMeta = getStatusMeta(item.expirationDate);
            return `
              <tr>
                <td>${escapeHtml(item.name)}</td>
                <td>${escapeHtml(item.category)}</td>
                <td>${escapeHtml(formatQuantity(item))}</td>
                <td>${item.expirationDate}</td>
                <td><span class="badge ${statusMeta.className}">${statusMeta.text}</span></td>
                <td>
                  <div class="action-buttons">
                    <button type="button" class="icon-btn" data-action="edit" data-id="${item.id}">수정</button>
                    <button type="button" class="icon-btn" data-action="delete" data-id="${item.id}">삭제</button>
                  </div>
                </td>
              </tr>
            `;
          }).join("");
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const success = app.addFridgeItem({
        name: nameInput.value,
        category: categoryInput.value,
        quantity: quantityInput.value || "1",
        unit: unitInput.value,
        expirationDate: expirationInput.value
      });

      if (!success) {
        setMessage("식재료명, 카테고리, 수량, 단위, 유통기한을 모두 입력해주세요.");
        return;
      }

      setMessage("");
      closeModal();
    });

    [searchInput, filterInput].forEach((element) => element.addEventListener("input", render));

    openModalButton.addEventListener("click", openModal);
    closeModalButton.addEventListener("click", closeModal);
    cancelModalButton.addEventListener("click", closeModal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });

    tableBody.addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const action = target.dataset.action;
      const itemId = Number(target.dataset.id);
      const current = app.getState();
      const selected = current.fridgeItems.find((item) => item.id === itemId);

      if (!selected) {
        return;
      }

      if (action === "delete") {
        app.deleteFridgeItem(itemId);
      }

      if (action === "edit") {
        const nextQuantity = window.prompt("수량을 입력해주세요.", selected.quantity);

        if (nextQuantity === null) {
          return;
        }

        const nextExpiration = window.prompt("유통기한을 입력해주세요. (YYYY-MM-DD)", selected.expirationDate);

        if (nextExpiration === null) {
          return;
        }

        app.updateFridgeItem(itemId, {
          quantity: nextQuantity.trim() || selected.quantity,
          expirationDate: nextExpiration.trim() || selected.expirationDate
        });
      }
    });

    unitInput.value = "개";
    expirationInput.value = getTodayString();
    render();
    window.addEventListener("nt-state-change", render);
  };

  const mountRecipes = () => {
    const container = document.getElementById("recipes-grid");
    const searchInput = document.getElementById("recipe-search");
    const difficultyFilter = document.getElementById("recipe-difficulty-filter");
    const sortSelect = document.getElementById("recipe-sort");
    const categoryChipContainer = document.getElementById("recipe-category-chips");
    const resultMeta = document.getElementById("recipe-result-meta");
    const recipeCategories = ["전체", "한식", "분식", "양식", "일식", "기타"];
    let selectedCategory = "전체";

    const render = () => {
      const current = app.getState();
      const keyword = searchInput.value.trim();
      const selectedDifficulty = difficultyFilter.value;
      const selectedSort = sortSelect.value;
      const analyzedRecipes = current.recipes.map((recipe) => ({
        ...recipe,
        category: getRecipeCategory(recipe),
        analysis: getRecipeAnalysis(recipe)
      }));
      const perfectCount = analyzedRecipes.filter((recipe) => recipe.analysis.matchRate === 100).length;
      const almostCount = analyzedRecipes.filter((recipe) => recipe.analysis.matchRate >= 60 && recipe.analysis.matchRate < 100).length;

      document.getElementById("recipe-summary-perfect").textContent = String(perfectCount);
      document.getElementById("recipe-summary-almost").textContent = String(almostCount);
      document.getElementById("recipe-summary-total").textContent = String(analyzedRecipes.length);

      categoryChipContainer.innerHTML = recipeCategories.map((category) => `
        <button
          type="button"
          class="recipe-category-chip ${selectedCategory === category ? "active" : ""}"
          data-recipe-category="${category}"
        >${category}</button>
      `).join("");

      const cards = analyzedRecipes
        .filter((recipe) => {
          const matchesKeyword = !keyword || recipe.title.includes(keyword) || recipe.description.includes(keyword) || recipe.ingredients.some((item) => item.includes(keyword));
          const matchesDifficulty = selectedDifficulty === "전체" || recipe.difficulty === selectedDifficulty;
          const matchesCategory = selectedCategory === "전체" || recipe.category === selectedCategory;
          return matchesKeyword && matchesDifficulty && matchesCategory;
        })
        .sort((left, right) => {
          if (selectedSort === "time") {
            return parseCookingMinutes(left.cookingTime) - parseCookingMinutes(right.cookingTime);
          }

          if (selectedSort === "title") {
            return left.title.localeCompare(right.title, "ko");
          }

          return right.analysis.matchRate - left.analysis.matchRate;
        });

      resultMeta.innerHTML = cards.length === 0
        ? `<div class="recipe-result-summary">조건에 맞는 레시피가 없습니다.</div>`
        : `<div class="recipe-result-summary"><strong>${cards.length}개</strong> 레시피가 검색되었습니다. 현재 필터: <span>${selectedCategory}</span>${selectedDifficulty !== "전체" ? ` · <span>${selectedDifficulty}</span>` : ""}</div>`;

      const difficultyOrder = ["쉬움", "보통", "어려움"];
      const grouped = difficultyOrder.map((difficulty) => ({
        difficulty,
        items: cards.filter((recipe) => recipe.difficulty === difficulty)
      })).filter((group) => group.items.length > 0);

      const cardMarkup = (recipe) => `
        <article class="recipe-card recipe-card-large">
          ${recipeThumbMarkup(recipe)}
          <div class="recipe-card-head">
            <div>
              <div class="recipe-card-category">${escapeHtml(recipe.category)}</div>
              <h3>${escapeHtml(recipe.title)}</h3>
              <p>${escapeHtml(recipe.description)}</p>
            </div>
            <span class="badge ${getDifficultyBadgeClass(recipe.difficulty)}">${escapeHtml(recipe.difficulty)}</span>
          </div>

          <div class="recipe-card-meta">
            <span>${svgIcon("clock", "recipe-inline-icon")} ${escapeHtml(recipe.cookingTime)}</span>
            <span>${svgIcon("servings", "recipe-inline-icon")} ${escapeHtml(recipe.servings || "2인분")}</span>
          </div>

          <div class="recipe-progress-head">
            <span>보유 재료 매칭</span>
            <strong>${recipe.analysis.matchRate}%</strong>
          </div>
          <div class="progress-bar recipe-progress">
            <div class="progress-fill recipe-progress-green" style="width:${recipe.analysis.matchRate}%;"></div>
          </div>

          <div class="tag-list recipe-tag-list">
            ${recipe.ingredients.slice(0, 4).map((item) => {
              const isAvailable = recipe.analysis.available.includes(item);
              return `<span class="tag ${isAvailable ? "green" : ""}">${escapeHtml(item)}</span>`;
            }).join("")}
            ${recipe.ingredients.length > 4 ? `<span class="tag">+${recipe.ingredients.length - 4}</span>` : ""}
          </div>

          <a href="./recipe-detail.html?recipeId=${recipe.id}" class="btn recipe-card-link">상세 보기</a>
        </article>
      `;

      container.className = "recipe-list-stack recipes-page-grid";
      container.innerHTML = cards.length === 0
        ? `<div class="card" style="text-align:center; color:#64748b;">조건에 맞는 레시피가 없습니다.</div>`
        : grouped.map((group) => `
            <section class="recipe-group-section">
              <div class="recipe-group-header">
                <div>
                  <div class="recipe-group-eyebrow">${group.items.length}개 메뉴</div>
                  <h2>${group.difficulty} 난이도</h2>
                </div>
                <span class="badge ${getDifficultyBadgeClass(group.difficulty)}">${group.difficulty}</span>
              </div>
              <div class="recipe-list-grid">
                ${group.items.slice(0, 2).map(cardMarkup).join("")}
              </div>
              ${group.items.length > 2 ? `<div class="recipe-group-more">외 ${group.items.length - 2}개 레시피</div>` : ""}
            </section>
          `).join("");
    };

    categoryChipContainer.addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement)) {
        return;
      }

      const chip = target.closest("[data-recipe-category]");

      if (!(chip instanceof HTMLElement)) {
        return;
      }

      selectedCategory = chip.dataset.recipeCategory;
      render();
    });

    [searchInput, difficultyFilter, sortSelect].forEach((element) => {
      element.addEventListener("input", render);
      element.addEventListener("change", render);
    });

    render();
    window.addEventListener("nt-state-change", render);
  };

  const mountRecipeDetail = () => {
    const params = new URLSearchParams(window.location.search);
    const recipeId = params.get("recipeId");
    const message = document.getElementById("recipe-detail-message");
    const addButton = document.getElementById("add-missing-items");

    const render = () => {
      const recipe = getRecipeById(recipeId);
      const analysis = getRecipeAnalysis(recipe);
      const relatedRecipes = app.getState().recipes.filter((item) => item.id !== recipe.id).slice(0, 3);
      const missingCount = analysis.missing.length;

      document.getElementById("recipe-title").textContent = recipe.title;
      document.getElementById("recipe-description").textContent = recipe.description;
      document.getElementById("recipe-hero-thumb").innerHTML = recipeThumbMarkup(recipe);
      document.getElementById("recipe-difficulty").textContent = recipe.difficulty;
      document.getElementById("recipe-difficulty").className = `badge ${recipe.difficulty === "쉬움" ? "badge-green" : "badge-yellow"}`;
      document.getElementById("recipe-time").textContent = recipe.cookingTime;
      document.getElementById("recipe-servings").textContent = recipe.servings || "2인분";
      document.getElementById("recipe-match").textContent = `${analysis.matchRate}%`;
      document.getElementById("recipe-calories").textContent = `${getNutritionMeta(recipe).calories}kcal`;
      document.getElementById("recipe-match-fill").style.width = `${analysis.matchRate}%`;
      document.getElementById("recipe-ingredient-summary").textContent = `${analysis.available.length}/${recipe.ingredients.length}`;
      document.getElementById("recipe-missing-title").textContent = missingCount > 0
        ? `${missingCount}개 재료가 부족합니다`
        : "모든 재료가 준비되었습니다";
      document.getElementById("recipe-missing-text").textContent = missingCount > 0
        ? "장보기 목록에 추가가 필요한 재료를 바로 담을 수 있습니다."
        : "지금 바로 조리를 시작해도 좋습니다.";
      document.getElementById("recipe-steps").innerHTML = recipe.steps.map((step, index) => `
        <div class="step-item">
          <div class="step-number">${index + 1}</div>
          <div>${escapeHtml(step)}</div>
        </div>
      `).join("");
      document.getElementById("recipe-tip").textContent = recipe.tip || "재료를 미리 손질해두면 조리가 훨씬 수월합니다.";
      document.getElementById("recipe-nutrition-grid").innerHTML = [
        { label: "칼로리", value: `${getNutritionMeta(recipe).calories}kcal` },
        { label: "탄수화물", value: `${getNutritionMeta(recipe).carbs}g` },
        { label: "단백질", value: `${getNutritionMeta(recipe).protein}g` },
        { label: "지방", value: `${getNutritionMeta(recipe).fat}g` }
      ].map((item) => `
        <div class="nutrition-card">
          <div class="nutrition-card-label">${item.label}</div>
          <div class="nutrition-card-value">${item.value}</div>
        </div>
      `).join("");
      document.getElementById("recipe-ingredients").innerHTML = recipe.ingredients.map((ingredient) => {
        const hasItem = analysis.available.includes(ingredient);
        return `
          <div class="recipe-ingredient-item ${hasItem ? "is-available" : ""}">
            <div class="recipe-ingredient-check">${hasItem ? "✓" : ""}</div>
            <div><strong>${escapeHtml(ingredient)}</strong></div>
            <span class="badge ${hasItem ? "badge-green" : "badge-yellow"}">${hasItem ? "보유" : "필요"}</span>
          </div>
        `;
      }).join("");
      document.getElementById("related-recipes").innerHTML = relatedRecipes.map((relatedRecipe) => `
        <a href="./recipe-detail.html?recipeId=${relatedRecipe.id}" class="card related-recipe-card">
          ${recipeThumbMarkup(relatedRecipe)}
          <h3>${escapeHtml(relatedRecipe.title)}</h3>
          <p>${escapeHtml(relatedRecipe.description)}</p>
          <div class="recipe-card-meta" style="margin-top:18px;">
            <span>${svgIcon("clock", "recipe-inline-icon")} ${escapeHtml(relatedRecipe.cookingTime)}</span>
            <span>${svgIcon("servings", "recipe-inline-icon")} ${escapeHtml(relatedRecipe.servings || "2인분")}</span>
          </div>
        </a>
      `).join("");

      addButton.dataset.recipeId = String(recipe.id);
      addButton.textContent = analysis.missing.length ? "장보기 목록에 추가" : "모든 재료를 이미 보유 중";
      addButton.disabled = analysis.missing.length === 0;
      addButton.classList.toggle("secondary", analysis.missing.length === 0);
    };

    addButton.addEventListener("click", () => {
      const result = app.addMissingIngredientsFromRecipe(Number(addButton.dataset.recipeId));
      message.textContent = result.addedCount > 0
        ? `${result.addedCount}개 항목을 장보기 리스트에 추가했습니다.`
        : "추가할 부족 재료가 없거나 이미 장보기 리스트에 있습니다.";
      message.style.display = "block";
    });

    render();
    window.addEventListener("nt-state-change", render);
  };

  const mountShopping = () => {
    const form = document.getElementById("shopping-form");
    const itemNameInput = document.getElementById("item-name");
    const itemQuantityInput = document.getElementById("item-quantity");
    const formMessage = document.getElementById("form-message");
    const shoppingList = document.getElementById("shopping-list");
    const autoModal = document.getElementById("shopping-auto-modal");
    const autoRecipes = document.getElementById("shopping-auto-recipes");
    const openAutoModalButton = document.getElementById("open-shopping-auto-modal");
    const closeAutoModalButton = document.getElementById("close-shopping-auto-modal");
    const cancelAutoModalButton = document.getElementById("cancel-shopping-auto-modal");
    const confirmAutoModalButton = document.getElementById("confirm-shopping-auto-modal");

    const setMessage = (text) => {
      formMessage.textContent = text;
      formMessage.style.display = text ? "block" : "none";
    };

    const openAutoModal = () => {
      autoModal.style.display = "flex";
      document.body.classList.add("modal-open");
    };

    const closeAutoModal = () => {
      autoModal.style.display = "none";
      document.body.classList.remove("modal-open");
    };

    const render = () => {
      const current = app.getState();
      const summary = getShoppingSummary();
      const recipeCards = current.recipes.map((recipe) => {
        const analysis = getRecipeAnalysis(recipe);
        return { ...recipe, analysis };
      });

      shoppingList.innerHTML = current.shoppingItems.length === 0
        ? `<div class="list-item" style="justify-content:center; color:#64748b;">등록된 장보기 항목이 없습니다.</div>`
        : current.shoppingItems.map((item) => `
            <div class="list-item">
              <div class="checkbox-row">
                <input type="checkbox" data-action="toggle" data-id="${item.id}" ${item.checked ? "checked" : ""} />
                <div>
                  <strong style="${item.checked ? "color:#94a3b8; text-decoration:line-through;" : ""}">${escapeHtml(item.name)}</strong><br />
                  <span style="color:#64748b;">수량 ${escapeHtml(item.quantity)} · ${item.checked ? "구매 완료" : escapeHtml(item.source)}</span>
                </div>
              </div>
              <button type="button" class="icon-btn" data-action="delete" data-id="${item.id}">삭제</button>
            </div>
          `).join("");

      document.getElementById("progress-text").textContent = `${summary.progress}%`;
      document.getElementById("progress-fill").style.width = `${summary.progress}%`;
      document.getElementById("summary-total").textContent = `전체 항목: ${summary.total}개`;
      document.getElementById("summary-completed").textContent = `구매 완료: ${summary.completed}개`;
      document.getElementById("summary-remaining").textContent = `남은 항목: ${summary.remaining}개`;

      autoRecipes.innerHTML = recipeCards.map((recipe) => `
        <label class="shopping-auto-recipe-card">
          <div class="shopping-auto-check">
            <input type="checkbox" data-recipe-checkbox value="${recipe.id}" ${recipe.analysis.missing.length > 0 ? "checked" : ""} />
          </div>
          <div class="shopping-auto-content">
            <div class="shopping-auto-title-row">
              <strong>${escapeHtml(recipe.title)}</strong>
            </div>
            <p class="shopping-auto-description">${escapeHtml(recipe.description)}</p>
            <div class="tag-list shopping-auto-tags">
              ${recipe.ingredients.slice(0, 5).map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}
              ${recipe.ingredients.length > 5 ? `<span class="tag">+${recipe.ingredients.length - 5}</span>` : ""}
            </div>
            <p class="shopping-auto-missing">
              ${recipe.analysis.missing.length > 0 ? `부족 재료 ${recipe.analysis.missing.length}개 자동 추가 가능` : "이미 모든 재료를 보유 중입니다."}
            </p>
          </div>
        </label>
      `).join("");
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = app.addShoppingItem({
        name: itemNameInput.value,
        quantity: itemQuantityInput.value || "1",
        source: "수동 추가"
      });

      if (!itemNameInput.value.trim()) {
        setMessage("장보기 항목 이름을 입력해주세요.");
        itemNameInput.focus();
        return;
      }

      setMessage(result.reason === "이미 존재" ? "이미 목록에 있는 항목이라 수량만 갱신했습니다." : "");
      form.reset();
      itemQuantityInput.value = "1";
      itemNameInput.focus();
    });

    openAutoModalButton.addEventListener("click", openAutoModal);
    closeAutoModalButton.addEventListener("click", closeAutoModal);
    cancelAutoModalButton.addEventListener("click", closeAutoModal);
    autoModal.addEventListener("click", (event) => {
      if (event.target === autoModal) {
        closeAutoModal();
      }
    });
    confirmAutoModalButton.addEventListener("click", () => {
      const selectedRecipeIds = Array.from(autoRecipes.querySelectorAll('[data-recipe-checkbox]:checked'))
        .map((input) => Number(input.value));

      if (selectedRecipeIds.length === 0) {
        setMessage("자동 생성할 레시피를 하나 이상 선택해주세요.");
        closeAutoModal();
        return;
      }

      let addedTotal = 0;
      selectedRecipeIds.forEach((recipeId) => {
        const result = app.addMissingIngredientsFromRecipe(recipeId);
        addedTotal += result.addedCount;
      });

      setMessage(addedTotal > 0 ? `${addedTotal}개 항목을 자동 생성했습니다.` : "추가할 부족 재료가 없거나 이미 목록에 있습니다.");
      closeAutoModal();
      render();
    });

    shoppingList.addEventListener("click", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLElement) || target.dataset.action !== "delete") {
        return;
      }

      app.deleteShoppingItem(Number(target.dataset.id));
    });

    shoppingList.addEventListener("change", (event) => {
      const target = event.target;

      if (!(target instanceof HTMLInputElement) || target.dataset.action !== "toggle") {
        return;
      }

      app.toggleShoppingItem(Number(target.dataset.id), target.checked);
    });

    render();
    window.addEventListener("nt-state-change", render);
  };

  const mountLogin = () => {
    const params = new URLSearchParams(window.location.search);
    const form = document.getElementById("login-form");
    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");
    const rememberInput = document.getElementById("login-remember");
    const message = document.getElementById("login-message");
    const statFridge = document.getElementById("login-stat-fridge");
    const statRecipes = document.getElementById("login-stat-recipes");
    const modal = document.getElementById("signup-suggest-modal");
    const modalText = document.getElementById("signup-suggest-text");
    const closeModalButton = document.getElementById("close-signup-suggest-modal");
    const cancelModalButton = document.getElementById("cancel-signup-suggest");
    const goSignupButton = document.getElementById("go-signup-page");
    const forgotPasswordButton = document.getElementById("forgot-password-button");
    const socialButtons = Array.from(document.querySelectorAll("[data-social-login]"));

    let suggestedEmail = "";

    const openModal = (email) => {
      suggestedEmail = email.trim();
      modalText.textContent = suggestedEmail
        ? `${suggestedEmail}로 가입된 회원정보가 없습니다. 먼저 회원가입을 진행해주세요.`
        : "가입된 회원정보가 없습니다. 먼저 회원가입을 진행해주세요.";
      modal.style.display = "flex";
      document.body.classList.add("modal-open");
    };

    const closeModal = () => {
      modal.style.display = "none";
      document.body.classList.remove("modal-open");
    };

    statFridge.textContent = String(state.fridgeItems.length);
    statRecipes.textContent = String(state.recipes.length);
    emailInput.value = params.get("email") || state.user.email;
    rememberInput.checked = Boolean(state.user.rememberSession);

    if (params.get("registered") === "1") {
      message.textContent = "회원가입이 완료되었습니다. 로그인해주세요.";
      message.style.display = "block";
      message.style.color = "#15803d";
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      message.style.color = "#dc2626";

      if (!emailInput.value.trim() || !passwordInput.value.trim()) {
        message.textContent = "이메일과 비밀번호를 모두 입력해주세요.";
        message.style.display = "block";
        return;
      }

      const result = app.loginMember({
        email: emailInput.value,
        password: passwordInput.value,
        rememberSession: rememberInput.checked
      });

      if (!result.ok) {
        if (result.reason === "member-not-found") {
          message.style.display = "none";
          openModal(emailInput.value);
          return;
        }

        message.textContent = "비밀번호가 올바르지 않습니다.";
        message.style.display = "block";
        return;
      }

      window.location.href = "./dashboard.html";
    });

    closeModalButton.addEventListener("click", closeModal);
    cancelModalButton.addEventListener("click", closeModal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });
    goSignupButton.addEventListener("click", () => {
      const query = suggestedEmail ? `?email=${encodeURIComponent(suggestedEmail)}` : "";
      window.location.href = `./signup.html${query}`;
    });
    forgotPasswordButton.addEventListener("click", () => {
      message.textContent = "비밀번호 찾기 기능은 준비 중입니다. 가입한 이메일로 다시 로그인해주세요.";
      message.style.display = "block";
      message.style.color = "#16a34a";
    });
    socialButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const provider = button.dataset.socialLogin === "google" ? "Google" : "카카오";
        message.textContent = `${provider} 간편 로그인은 준비 중입니다. 현재는 이메일 로그인으로 이용해주세요.`;
        message.style.display = "block";
        message.style.color = "#16a34a";
      });
    });
  };

  const mountSignup = () => {
    const params = new URLSearchParams(window.location.search);
    const form = document.getElementById("signup-form");
    const emailInput = document.getElementById("signup-email");
    const passwordInput = document.getElementById("signup-password");
    const passwordConfirmInput = document.getElementById("signup-password-confirm");
    const nicknameInput = document.getElementById("signup-nickname");
    const message = document.getElementById("signup-message");
    const statRecipes = document.getElementById("signup-stat-recipes");

    if (statRecipes) {
      statRecipes.textContent = String(state.recipes.length);
    }
    emailInput.value = params.get("email") || "";

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!emailInput.value.trim() || !passwordInput.value.trim() || !passwordConfirmInput.value.trim() || !nicknameInput.value.trim()) {
        message.textContent = "이메일, 비밀번호, 비밀번호 확인, 닉네임을 모두 입력해주세요.";
        message.style.display = "block";
        return;
      }

      if (passwordInput.value !== passwordConfirmInput.value) {
        message.textContent = "비밀번호와 비밀번호 확인이 일치하지 않습니다.";
        message.style.display = "block";
        return;
      }

      const result = app.registerMember({
        email: emailInput.value,
        password: passwordInput.value,
        nickname: nicknameInput.value
      });

      if (!result.ok) {
        if (result.reason === "duplicate-email") {
          message.textContent = "이미 가입된 이메일입니다. 로그인 페이지에서 로그인해주세요.";
        } else if (result.reason === "weak-password") {
          message.textContent = "비밀번호는 8자 이상으로 입력해주세요.";
        } else {
          message.textContent = "회원가입 정보를 다시 확인해주세요.";
        }
        message.style.display = "block";
        return;
      }

      window.location.href = `./login.html?registered=1&email=${encodeURIComponent(normalizeEmail(emailInput.value))}`;
    });
  };

  const mountAccount = () => {
    const nicknameInput = document.getElementById("account-nickname");
    const emailInput = document.getElementById("account-email");
    const rememberInput = document.getElementById("account-remember");
    const createdAtText = document.getElementById("account-created-at");
    const fridgeCount = document.getElementById("account-fridge-count");
    const shoppingCount = document.getElementById("account-shopping-count");
    const urgentCount = document.getElementById("account-urgent-count");
    const recipeCount = document.getElementById("account-recipe-count");
    const nameHero = document.getElementById("account-name-hero");
    const emailHero = document.getElementById("account-email-hero");
    const message = document.getElementById("account-message");
    const form = document.getElementById("account-form");
    const logoutButton = document.getElementById("account-logout-button");

    const formatDateTime = (value) => {
      if (!value) {
        return "가입일 정보 없음";
      }

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return "가입일 정보 없음";
      }

      return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric",
        month: "long",
        day: "numeric"
      }).format(date);
    };

    const render = () => {
      const current = app.getState();
      const member = findMemberByEmail(current.user.email);
      const urgentItems = current.fridgeItems.filter((item) => diffDays(item.expirationDate) <= 3);
      const shoppingSummary = getShoppingSummary();

      nicknameInput.value = current.user.nickname || "";
      emailInput.value = current.user.email || "";
      rememberInput.checked = Boolean(current.user.rememberSession);
      createdAtText.textContent = formatDateTime(member && member.createdAt);
      nameHero.textContent = current.user.nickname || "사용자";
      emailHero.textContent = current.user.email || "이메일 정보 없음";
      fridgeCount.textContent = String(current.fridgeItems.length);
      shoppingCount.textContent = String(shoppingSummary.remaining);
      urgentCount.textContent = String(urgentItems.length);
      recipeCount.textContent = String(current.recipes.length);
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const result = app.updateProfile({
        nickname: nicknameInput.value
      });

      if (!result.ok) {
        message.textContent = "닉네임을 입력해주세요.";
        message.style.display = "block";
        message.style.color = "#dc2626";
        return;
      }

      message.textContent = "계정 정보가 저장되었습니다.";
      message.style.display = "block";
      message.style.color = "#16a34a";
      render();
    });

    logoutButton.addEventListener("click", () => {
      app.logout();
      window.location.href = "./login.html";
    });

    render();
    window.addEventListener("nt-state-change", render);
  };

  const bindLogoutButtons = () => {
    document.querySelectorAll("[data-logout-button]").forEach((button) => {
      button.addEventListener("click", () => {
        app.logout();
        window.location.href = "./login.html";
      });
    });
  };

  window.NaengTerlApp = app;

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    const isPublicPage = page === "login" || page === "signup" || page === "admin";

    if (!isPublicPage && !state.user.isLoggedIn) {
      window.location.href = "./login.html";
      return;
    }

    if (page === "dashboard") {
      mountDashboard();
    }

    if (page === "fridge") {
      mountFridge();
    }

    if (page === "recipes") {
      mountRecipes();
    }

    if (page === "recipe-detail") {
      mountRecipeDetail();
    }

    if (page === "shopping") {
      mountShopping();
    }

    if (page === "login") {
      mountLogin();
    }

    if (page === "signup") {
      mountSignup();
    }

    if (page === "account") {
      mountAccount();
    }

    if (page === "weekly-plan") {
      mountWeeklyPlanPage();
    }

    bindLogoutButtons();
  });
})();
