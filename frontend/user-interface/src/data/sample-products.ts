import type { CreateProductPayload } from "@/services/product.service";

export interface SampleProduct {
  product: CreateProductPayload;
  sku: string;
}

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    product: {
      name: "Bàn phím cơ Custom Akko Mod007 v3",
      description: "Layout 75%, Gasket mount, RGB mạch xuôi",
      price: 2450000,
      brand: "Akko",
      category: "Bàn phím",
      imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&q=80",
    },
    sku: "AKKO-MOD007-V3",
  },
  {
    product: {
      name: "Chuột không dây Logitech G Pro X Superlight",
      description: "Trọng lượng siêu nhẹ dưới 63g, cảm biến HERO 25K",
      price: 2990000,
      brand: "Logitech",
      category: "Chuột",
      imageUrl: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=500&q=80",
    },
    sku: "LOGI-GPRO-X-SL",
  },
  {
    product: {
      name: "Tai nghe Sony WH-1000XM5 Chống ồn",
      description: "Công nghệ chống ồn chủ động hàng đầu, pin 30 giờ",
      price: 6890000,
      brand: "Sony",
      category: "Tai nghe",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80",
    },
    sku: "SONY-WH1000XM5",
  },
  {
    product: {
      name: "Màn hình Dell UltraSharp U2724D 27 inch 2K",
      description: "Tấm nền IPS Black, 120Hz, độ phủ màu 100% sRGB",
      price: 8490000,
      brand: "Dell",
      category: "Màn hình",
      imageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&q=80",
    },
    sku: "DELL-U2724D",
  },
];
