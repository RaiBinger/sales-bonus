/**
 * Функция для расчета выручки
 * @param purchase запись о покупке
 * @param _product карточка товара
 * @returns {number}
 */
function calculateSimpleRevenue(purchase, _product) {
   // @TODO: Расчет выручки от операции
   const { discount, sale_price, quantity } = purchase;
   const discountFactor = 1 - discount / 100;
   return sale_price * quantity * discountFactor;
}

/**
 * Функция для расчета бонусов
 * @param index порядковый номер в отсортированном массиве
 * @param total общее число продавцов
 * @param seller карточка продавца
 * @returns {number}
 */
function calculateBonusByProfit(index, total, seller) {
    // @TODO: Расчет бонуса от позиции в рейтинге
    const { profit } = seller;
    if (index === 0) {
        return profit * 0.15;
    } else if (index === 1 || index === 2) {
        return profit * 0.10;
    } else if (index === total - 1) {
        return 0;
    } else {
        return profit * 0.05;
    }
}

/**
 * Функция для анализа данных продаж
 * @param data
 * @param options
 * @returns {{revenue, top_products, bonus, name, sales_count, profit, seller_id}[]}
 */
function analyzeSalesData(data, options) {
// @TODO: Проверка входных данных
    if (!data) {
        throw new Error("Некорретные данные");
    };
    const dataKeysArr = Object.keys(data);
    // console.log(dataKeysArr);
    dataKeysArr.forEach(item => {
        if (!Array.isArray(data[item]) || data[item].length === 0) {
            throw new Error(`${item} должно быть непустым массивом`)
        }
    });
// @TODO: Проверка наличия опций
    const { calculateRevenue, calculateBonus } = options;
    if (!calculateRevenue
        || !calculateBonus
        || typeof calculateRevenue !== 'function'
        || typeof calculateBonus !== 'function') {
        throw new Error("Нет опций для расчета");
    };
// @TODO: Подготовка промежуточных данных для сбора статистики
    const sellerStats = data.sellers.map(seller => {
        return {
            id: seller.id,
            name: `${seller.first_name} ${seller.last_name}`,
            revenue: 0,
            profit: 0,
            sales_count: 0,
            products_sold: {}
        };
    });
    // console.log(sellerStats);
// @TODO: Индексация продавцов и товаров для быстрого доступа
    const sellerIndex = sellerStats.reduce((result, seller) => {
        result[seller.id] = seller;
        return result;
    }, {});
    // console.log("sellerIndex", sellerIndex);

    const productIndex = data.products.reduce((result, product) => {
        result[product.sku] = product;
        return result;
    }, {});
    // console.log("productIndex", productIndex);
// @TODO: Расчет выручки и прибыли для каждого продавца
    data.purchase_records.forEach(record => {
        const seller = sellerIndex[record.seller_id];
        seller.sales_count += 1;
        seller.revenue += record.total_amount;
        record.items.forEach(item => {
            const product = productIndex[item.sku];
            // console.log(productIndex[item.sku]);
            const cost = product.purchase_price * item.quantity;                
            const revenue = calculateRevenue(item);
            // console.log(item);
            const profit = revenue - cost;
            // console.log(profit);
            // console.log(item.sku, "cost", cost, "revenue", revenue, "profit", profit, "quantity", item.quantity);
            seller.profit += profit;
            if (!seller.products_sold[item.sku]) {
                seller.products_sold[item.sku] = item.quantity;
                // console.log(seller.products_sold);
            } else {
                seller.products_sold[item.sku] += item.quantity;
            }
            // seller.products_sold[item.sku] += item.quantity;
            // console.log(item);
            // console.log(seller.products_sold);
            // console.log(seller.products_sold[item.sku]);
        });
    });
// @TODO: Сортировка продавцов по прибыли
    sellerStats.sort((a, b) => b.profit - a.profit); 
    // console.log("sellerStats", sellerStats);
// @TODO: Назначение премий на основе ранжирования        
    sellerStats.forEach((seller, index) => {
        seller.bonus = calculateBonus(index, sellerStats.length, seller);
        seller.top_products = Object.entries(seller.products_sold)
            .map(([sku, quantity]) => ({sku, quantity}))
            .sort((a, b) => b.quantity - a.quantity)
            .slice(0, 10);
        // console.log("seller.top_product", seller.top_products);
    });
// @TODO: Подготовка итоговой коллекции с нужными полями
    return sellerStats.map(seller => ({
        seller_id: seller.id, // Строка, идентификатор продавца
        name: seller.name, // Строка, имя продавца
        revenue: +seller.revenue.toFixed(2), // Число с двумя знаками после точки, выручка продавца
        profit: +seller.profit.toFixed(2), // Число с двумя знаками после точки, прибыль продавца
        sales_count: Math.round(seller.sales_count), // Целое число, количество продаж продавца
        top_products: seller.top_products, // Массив объектов вида: { "sku": "SKU_008","quantity": 10}, топ-10 товаров продавца
        bonus: +seller.bonus.toFixed(2) // Число с двумя знаками после точки, бонус продавца
    }));
    // console.log(sellerStats.top_products);
}
